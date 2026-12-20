import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { apiRateLimits } from "./schema";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt: Date;
  windowSeconds: number;
};

function windowStartFor(period: "minute" | "day" | "month", now = new Date()) {
  if (period === "minute") {
    return new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        now.getUTCHours(),
        now.getUTCMinutes(),
      ),
    );
  }
  if (period === "day") {
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
  }
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

function windowSeconds(period: "minute" | "day" | "month") {
  if (period === "minute") return 60;
  if (period === "day") return 86_400;
  const start = windowStartFor("month");
  const end = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
  );
  return Math.floor((end.getTime() - start.getTime()) / 1000);
}

/**
 * Fixed-window rate limiter backed by Postgres so limits are consistent
 * across every server instance.
 */
export async function checkRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  period: "minute" | "day" | "month" = "minute",
): Promise<RateLimitResult> {
  if (!Number.isFinite(limit) || limit <= 0) {
    return {
      allowed: true,
      remaining: 0,
      limit: 0,
      resetAt: new Date(Date.now() + windowSeconds(period) * 1000),
      windowSeconds: windowSeconds(period),
    };
  }

  const windowStart = windowStartFor(period);
  const seconds = windowSeconds(period);
  const resetAt = new Date(windowStart.getTime() + seconds * 1000);

  const rows = await db.execute<{ count: number }>(sql`
    insert into api_rate_limits (id, scope, identifier, window_start, count, updated_at)
    values (${crypto.randomUUID()}, ${scope}, ${identifier}, ${windowStart}, 1, now())
    on conflict (scope, identifier, window_start)
      do update set count = api_rate_limits.count + 1, updated_at = now()
    returning count
  `);

  const list = (rows as unknown as { rows?: { count: number }[] }).rows ?? [];
  const count = list[0]?.count ?? 1;

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    limit,
    resetAt,
    windowSeconds: seconds,
  };
}

/** Reads the current count without incrementing it. */
export async function readRateLimit(
  scope: string,
  identifier: string,
  period: "minute" | "day" | "month" = "minute",
) {
  const windowStart = windowStartFor(period);
  const row = await db.query.apiRateLimits.findFirst({
    where: and(
      eq(apiRateLimits.scope, scope),
      eq(apiRateLimits.identifier, identifier),
      eq(apiRateLimits.windowStart, windowStart),
    ),
  });
  return row?.count ?? 0;
}
