import { and, eq, gte, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import {
  apiCatalog,
  apiPricing,
  apiUsageLogs,
  customerApiLimits,
  customerApiKeys,
} from "./schema";

export type ApiLimits = {
  dailyLimit: number;
  monthlyLimit: number;
  requestQuota: number;
  source: "pricing" | "customer" | "key" | "catalog";
};

/**
 * Resolves the effective limits for a customer and an API.
 *
 * Precedence: customer override → API key quota → API pricing row →
 * catalogue defaults. The customer override is stored per API and written by
 * the admin panel, so limits stay configurable without code changes.
 */
export async function resolveLimits(
  apiId: string,
  userId: string,
  keyId?: string | null,
): Promise<ApiLimits> {
  const api = await db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.id, apiId),
  });
  const pricing = await db.query.apiPricing.findFirst({
    where: eq(apiPricing.apiId, apiId),
  });
  const override = await db.query.customerApiLimits.findFirst({
    where: and(
      eq(customerApiLimits.userId, userId),
      eq(customerApiLimits.apiId, apiId),
    ),
  });
  const key = keyId
    ? await db.query.customerApiKeys.findFirst({
        where: eq(customerApiKeys.id, keyId),
      })
    : null;

  const daily = override?.dailyLimit ?? pricing?.dailyLimit ?? 0;
  const monthly = override?.monthlyLimit ?? pricing?.monthlyLimit ?? 0;
  const quota =
    override?.requestQuota ??
    key?.monthlyQuota ??
    pricing?.requestQuota ??
    api?.monthlyQuota ??
    0;

  return {
    dailyLimit: daily,
    monthlyLimit: monthly,
    requestQuota: quota,
    source: override
      ? "customer"
      : key?.monthlyQuota
        ? "key"
        : pricing
          ? "pricing"
          : "catalog",
  };
}

/** Requests made by the customer for this API since midnight UTC. */
export async function countToday(apiId: string, userId: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(apiUsageLogs)
    .where(
      and(
        eq(apiUsageLogs.apiId, apiId),
        eq(apiUsageLogs.userId, userId),
        gte(apiUsageLogs.createdAt, start),
      ),
    );
  return rows[0]?.count ?? 0;
}

/** Requests made by the customer for this API during the current month. */
export async function countThisMonth(apiId: string, userId: string) {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(apiUsageLogs)
    .where(
      and(
        eq(apiUsageLogs.apiId, apiId),
        eq(apiUsageLogs.userId, userId),
        gte(apiUsageLogs.createdAt, start),
      ),
    );
  return rows[0]?.count ?? 0;
}

/**
 * Stores the limits granted by a purchase. The row is the customer-specific
 * override, so admins can later raise or lower it without touching code.
 */
export async function grantEntitlements(
  userId: string,
  params: {
    apiId?: string | null;
    planId?: string | null;
    requestQuota?: number;
    durationDays?: number;
    orderId?: string | null;
  },
) {
  if (!params.apiId) return;
  if (!params.requestQuota || params.requestQuota <= 0) return;

  const existing = await db.query.customerApiLimits.findFirst({
    where: and(
      eq(customerApiLimits.userId, userId),
      eq(customerApiLimits.apiId, params.apiId),
    ),
  });

  if (existing) {
    await db
      .update(customerApiLimits)
      .set({
        requestQuota: params.requestQuota,
        updatedAt: new Date(),
      })
      .where(eq(customerApiLimits.id, existing.id));
    return;
  }

  await db.insert(customerApiLimits).values({
    id: crypto.randomUUID(),
    userId,
    apiId: params.apiId,
    requestQuota: params.requestQuota,
    monthlyLimit: params.requestQuota,
    dailyLimit: Math.max(1, Math.ceil(params.requestQuota / 30)),
    note: params.orderId ? `Granted by order ${params.orderId}` : null,
  });
}
