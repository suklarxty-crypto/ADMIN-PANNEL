import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { adminRoles, adminUserModules, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import {
  grantModuleToAdmin,
  modulesForAdmin,
  revokeModuleFromAdmin,
  MODULE_DEFINITIONS,
} from "@/lib/admin-modules";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(10).max(128),
  role: z.enum(["super_admin", "admin", "support", "payment_admin", "viewer"]),
  modules: z.array(z.string().trim().min(1)).default([]),
});

const moduleSchema = z.object({
  userId: z.string().min(1),
  moduleKey: z.string().min(1),
  action: z.enum(["grant", "revoke"]),
});

/** Lists the admin accounts and the modules granted to each of them. */
export async function GET() {
  const auth = await requireModuleApi("admins");
  if (auth.response) return auth.response;

  try {
    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        twoFactorEnabled: user.twoFactorEnabled,
        banned: user.banned,
        createdAt: user.createdAt,
        role: adminRoles.role,
        roleCreatedAt: adminRoles.createdAt,
      })
      .from(adminRoles)
      .innerJoin(user, eq(user.id, adminRoles.userId))
      .orderBy(asc(adminRoles.role), asc(user.name));

    const grants = await db.select().from(adminUserModules);

    const data = [];
    for (const row of rows) {
      const own = grants
        .filter((grant) => grant.userId === row.id)
        .map((grant) => grant.moduleKey);
      const roleModules = await modulesForAdmin(row.id, row.role);
      data.push({
        ...row,
        extraModules: own,
        effectiveModules: roleModules,
      });
    }

    return NextResponse.json({
      data,
      modules: MODULE_DEFINITIONS,
    });
  } catch (error) {
    return serverError(error);
  }
}

/**
 * Creates an admin account. The owner can pick the role and the modules the
 * new admin may reach.
 */
export async function POST(request: Request) {
  const auth = await requireModuleApi("admins");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid admin account.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { email, name, password, role, modules } = parsed.data;

    const existing = await db.query.user.findFirst({
      where: eq(user.email, email),
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const { auth: betterAuth } = await import("@/lib/auth");
    const origin = process.env.BETTER_AUTH_URL || "http://localhost:4000";

    const created = await betterAuth.api.signUpEmail({
      body: { email, password, name },
      headers: new Headers({ host: new URL(origin).host, origin }),
    });

    const userId = created.user.id;

    await db
      .update(user)
      .set({ role, emailVerified: true, updatedAt: new Date() })
      .where(eq(user.id, userId));

    await db
      .insert(adminRoles)
      .values({ id: crypto.randomUUID(), userId, role })
      .onConflictDoUpdate({
        target: adminRoles.userId,
        set: { role, updatedAt: new Date() },
      });

    for (const moduleKey of modules) {
      await grantModuleToAdmin(userId, moduleKey);
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "admin.create",
      entity: "admin_roles",
      entityId: userId,
      metadata: { email, role, modules },
      severity: "critical",
    });

    return NextResponse.json(
      { data: { id: userId, email, name, role, modules } },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}

/** Grants or revokes a module for one admin. */
export async function PATCH(request: Request) {
  const auth = await requireModuleApi("admins");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = moduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid module change.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { userId, moduleKey, action } = parsed.data;

    const target = await db.query.adminRoles.findFirst({
      where: eq(adminRoles.userId, userId),
    });
    if (!target) {
      return NextResponse.json(
        { error: "Admin account not found." },
        { status: 404 },
      );
    }
    if (target.role === "super_admin") {
      return NextResponse.json(
        { error: "The owner always has access to every module." },
        { status: 409 },
      );
    }

    if (action === "grant") {
      await grantModuleToAdmin(userId, moduleKey);
    } else {
      await revokeModuleFromAdmin(userId, moduleKey);
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: `admin.module_${action}`,
      entity: "admin_user_modules",
      entityId: userId,
      metadata: { moduleKey },
      severity: "warning",
    });

    return NextResponse.json({
      data: { userId, moduleKey, modules: await modulesForAdmin(userId, target.role) },
    });
  } catch (error) {
    return serverError(error);
  }
}
