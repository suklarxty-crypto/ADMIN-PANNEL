import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { loginAttempts, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("security");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const outcome = url.searchParams.get("outcome");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(loginAttempts.identifier, `%${search}%`),
        ilike(loginAttempts.email, `%${search}%`),
        ilike(loginAttempts.ipAddress, `%${search}%`),
      ),
    );
  }
  if (outcome === "success") conditions.push(eq(loginAttempts.success, true));
  if (outcome === "failure") conditions.push(eq(loginAttempts.success, false));

  const attempts = await db
    .select()
    .from(loginAttempts)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(loginAttempts.createdAt))
    .limit(100);

  const [failedCount] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.success, false),
        sql`${loginAttempts.createdAt} > now() - interval '24 hours'`,
      ),
    );

  const [suspicious] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.success, false),
        sql`${loginAttempts.createdAt} > now() - interval '1 hour'`,
      ),
    );

  return NextResponse.json({
    data: attempts,
    stats: {
      failedLast24h: failedCount?.value ?? 0,
      failedLastHour: suspicious?.value ?? 0,
    },
  });
}

const schema = z.object({
  identifier: z.string().min(1),
  email: z.string().optional().nullable(),
  success: z.boolean(),
  reason: z.string().max(200).optional().nullable(),
  ipAddress: z.string().max(80).optional().nullable(),
  userAgent: z.string().max(400).optional().nullable(),
});

export async function POST(request: Request) {
  const auth = await requireModuleApi("security");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid login attempt." },
        { status: 422 },
      );
    }

    const [created] = await db
      .insert(loginAttempts)
      .values({
        id: crypto.randomUUID(),
        identifier: parsed.data.identifier,
        email: parsed.data.email ?? null,
        success: parsed.data.success,
        reason: parsed.data.reason ?? null,
        ipAddress: parsed.data.ipAddress ?? null,
        userAgent: parsed.data.userAgent ?? null,
      })
      .returning();

    if (!parsed.data.success) {
      await writeAudit({
        actorId: auth.session.userId,
        actorEmail: auth.session.email,
        action: "auth.login_failed",
        entity: "login_attempts",
        entityId: created.id,
        severity: "warning",
        metadata: { identifier: parsed.data.identifier },
      });
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

