import { and, desc, eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import { adminIpAllowlist, securityEvents, session } from "./schema";
import { notify } from "./notifications";

/**
 * Number of trusted reverse proxies in front of the application.
 *
 * Only proxies listed in `TRUSTED_PROXY_COUNT` are believed, so a client
 * cannot spoof `x-forwarded-for` to bypass the allowlist. When the count is
 * zero no forwarded header is trusted at all and the client IP stays unknown,
 * which makes the allowlist fail closed.
 */
export function trustedProxyCount() {
  const raw = Number.parseInt(process.env.TRUSTED_PROXY_COUNT ?? "1", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

/**
 * Client IP taken from the request, honouring the trusted proxy headers.
 *
 * Only proxies listed in `TRUSTED_PROXY_COUNT` are believed, so a client
 * cannot spoof `x-forwarded-for` to bypass the allowlist.
 */
export function clientIp(headers: Headers, proxies = trustedProxyCount()) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded && proxies > 0) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length === 0) return null;
    // The right-most entries belong to the trusted proxies, so the client IP
    // is the entry just before them.
    const index = Math.max(0, parts.length - proxies);
    return parts[index] ?? null;
  }
  if (proxies === 0 && process.env.NODE_ENV !== "production") {
    // Local development runs without a reverse proxy, so no forwarded header
    // is present. The loopback address keeps the allowlist usable while
    // development; production stays fail-closed.
    return "127.0.0.1";
  }
  return null;
}

export type IpDecision = {
  allowed: boolean;
  reason: string | null;
  scope: string | null;
};

/**
 * Checks the sign-in IP against the allowlist. When the allowlist holds any
 * enabled entry for a scope, only those addresses may sign in.
 */
export async function checkIpAllowlist(
  ip: string | null,
  scope: "all" | "owner" = "all",
): Promise<IpDecision> {
  const rows = await db.select().from(adminIpAllowlist).where(eq(adminIpAllowlist.enabled, true));
  if (rows.length === 0) return { allowed: true, reason: null, scope: null };

  const relevant = rows.filter(
    (row) => row.scope === "all" || row.scope === scope,
  );
  if (relevant.length === 0) return { allowed: true, reason: null, scope: null };

  if (!ip) {
    return {
      allowed: false,
      reason: "The client IP could not be determined.",
      scope: relevant[0].scope,
    };
  }

  const match = relevant.find((row) => row.ip === ip);
  if (match) {
    await db
      .update(adminIpAllowlist)
      .set({ lastSeenAt: new Date() })
      .where(eq(adminIpAllowlist.id, match.id));
    return { allowed: true, reason: null, scope: match.scope };
  }

  return {
    allowed: false,
    reason: "Sign-in from this IP address is not allowed.",
    scope: relevant[0].scope,
  };
}

export async function listIpAllowlist() {
  return db
    .select()
    .from(adminIpAllowlist)
    .orderBy(desc(adminIpAllowlist.createdAt));
}

export async function addIpAllowlist(params: {
  ip: string;
  label?: string | null;
  scope?: string;
  createdBy?: string | null;
}) {
  const [row] = await db
    .insert(adminIpAllowlist)
    .values({
      id: crypto.randomUUID(),
      ip: params.ip.trim(),
      label: params.label ?? null,
      scope: params.scope ?? "all",
      enabled: true,
      createdBy: params.createdBy ?? null,
    })
    .returning();
  return row;
}

export async function removeIpAllowlist(id: string) {
  await db.delete(adminIpAllowlist).where(eq(adminIpAllowlist.id, id));
}

/** Records a security event and notifies the owner when relevant. */
export async function recordSecurityEvent(params: {
  type: string;
  userId?: string | null;
  email?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  severity?: "info" | "warning" | "critical";
  metadata?: Record<string, unknown> | null;
  notifyOwner?: boolean;
}) {
  await db.insert(securityEvents).values({
    id: crypto.randomUUID(),
    type: params.type,
    userId: params.userId ?? null,
    email: params.email ?? null,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
    severity: params.severity ?? "info",
    metadata: params.metadata ?? null,
  });

  if (params.notifyOwner) {
    const owners = await db.query.user.findMany({
      columns: { id: true, email: true },
      where: (t, { eq }) => eq(t.role, "super_admin"),
    });
    for (const owner of owners) {
      await notify({
        userId: owner.id,
        title: "Security alert",
        body: `${params.type}${params.email ? ` — ${params.email}` : ""}${
          params.ipAddress ? ` from ${params.ipAddress}` : ""
        }`,
        type: params.severity === "critical" ? "error" : "warning",
      });
    }
  }
}

export async function listSecurityEvents(limit = 100) {
  return db
    .select()
    .from(securityEvents)
    .orderBy(desc(securityEvents.createdAt))
    .limit(limit);
}

/** Revokes every active session of a user (session revocation). */
export async function revokeUserSessions(userId: string) {
  const result = await db.execute(sql`
    delete from session where user_id = ${userId}
  `);
  return (result as unknown as { rowCount?: number }).rowCount ?? 0;
}

/** Revokes every session except the current one. */
export async function revokeOtherSessions(userId: string, currentSessionId: string) {
  const result = await db.execute(sql`
    delete from session
     where user_id = ${userId}
       and id <> ${currentSessionId}
  `);
  return (result as unknown as { rowCount?: number }).rowCount ?? 0;
}

export async function listUserSessions(userId: string) {
  return db
    .select()
    .from(session)
    .where(eq(session.userId, userId))
    .orderBy(desc(session.createdAt));
}
