import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { creditBalances, subscriptions, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("customers");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(ilike(user.email, `%${search}%`), ilike(user.name, `%${search}%`)),
    );
  }
  if (status === "banned") conditions.push(eq(user.banned, true));
  if (status === "active") conditions.push(eq(user.banned, false));

  const customers = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(user.createdAt));

  const balances = await db.select().from(creditBalances);
  const subs = await db.select().from(subscriptions);

  const data = customers.map((customer) => ({
    ...customer,
    credits:
      balances.find((balance) => balance.userId === customer.id)?.balance ?? 0,
    subscription:
      subs.find(
        (sub) => sub.userId === customer.id && sub.status === "active",
      ) ?? null,
  }));

  return NextResponse.json({ data });
}

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("customers");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = z
      .object({
        userId: z.string().min(1),
        banned: z.boolean().optional(),
        banReason: z.string().max(300).optional().nullable(),
        role: z.string().optional(),
        emailVerified: z.boolean().optional(),
      })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid customer update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const patch: Record<string, unknown> = {};
    if (parsed.data.banned !== undefined) {
      patch.banned = parsed.data.banned;
      patch.banReason = parsed.data.banned
        ? parsed.data.banReason ?? "Suspended by administrator"
        : null;
    }
    if (parsed.data.emailVerified !== undefined) {
      patch.emailVerified = parsed.data.emailVerified;
    }
    if (parsed.data.role !== undefined) {
      patch.role = parsed.data.role;
    }

    const [updated] = await db
      .update(user)
      .set(patch)
      .where(eq(user.id, parsed.data.userId))
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "customer.update",
      entity: "user",
      entityId: parsed.data.userId,
      metadata: patch,
      severity: parsed.data.banned ? "critical" : "info",
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
