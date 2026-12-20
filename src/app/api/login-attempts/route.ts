import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { loginAttempts } from "@/lib/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  identifier: z.string().min(1).max(200),
  success: z.boolean(),
  reason: z.string().max(200).optional().nullable(),
  ipAddress: z.string().max(80).optional().nullable(),
  userAgent: z.string().max(400).optional().nullable(),
});

/**
 * Records a login attempt and reports the remaining attempts before the
 * account is temporarily locked.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid attempt." }, { status: 422 });
    }

    const identifier = parsed.data.identifier.toLowerCase();
    const ip = parsed.data.ipAddress ?? "unknown";

    const limit = await checkRateLimit("login:ip", ip, 20, "minute");
    const perUser = await checkRateLimit("login:identifier", identifier, 8, "minute");

    await db.insert(loginAttempts).values({
      id: crypto.randomUUID(),
      identifier,
      email: identifier.includes("@") ? identifier : null,
      success: parsed.data.success,
      reason: parsed.data.reason ?? null,
      ipAddress: parsed.data.ipAddress ?? null,
      userAgent: parsed.data.userAgent ?? null,
    });

    if (!parsed.data.success) {
      await writeAudit({
        action: "auth.login_failed",
        entity: "login_attempts",
        severity: "warning",
        ipAddress: parsed.data.ipAddress ?? null,
        metadata: { identifier, reason: parsed.data.reason ?? null },
      });
    }

    const locked = !limit.allowed || !perUser.allowed;

    return NextResponse.json({
      ok: true,
      locked,
      attemptsRemaining: Math.max(0, Math.min(limit.remaining, perUser.remaining)),
      retryAfterSeconds: locked ? Math.ceil(limit.resetAt.getTime() / 1000 - Date.now() / 1000) : null,
    });
  } catch {
    return NextResponse.json({ error: "Could not record attempt." }, { status: 500 });
  }
}
