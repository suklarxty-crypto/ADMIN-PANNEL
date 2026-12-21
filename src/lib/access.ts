import { and, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import {
  apiCatalog,
  customerApiAccess,
  planApiAccess,
  plans,
  subscriptions,
} from "./schema";

export type Entitlement = {
  apiId: string;
  source: "purchase" | "plan" | "key";
  planId: string | null;
  planName: string | null;
  expiresAt: Date | null;
  grantedAt: Date | null;
};

export type ApiAccess = {
  api: typeof apiCatalog.$inferSelect;
  entitlements: Entitlement[];
  hasAccess: boolean;
};

/**
 * Resolves every API the customer can call: direct purchases, active plan
 * subscriptions and explicitly scoped keys. Expired or cancelled
 * subscriptions never grant access.
 */
export async function resolveCustomerApis(
  userId: string,
): Promise<Map<string, ApiAccess>> {
  const result = new Map<string, ApiAccess>();

  const allApis = await db.select().from(apiCatalog);
  for (const api of allApis) {
    result.set(api.id, { api, entitlements: [], hasAccess: false });
  }

  const granted = await db
    .select({
      apiId: customerApiAccess.apiId,
      orderId: customerApiAccess.orderId,
      grantedAt: customerApiAccess.grantedAt,
    })
    .from(customerApiAccess)
    .where(eq(customerApiAccess.userId, userId));

  for (const grant of granted) {
    const entry = result.get(grant.apiId);
    if (!entry) continue;
    entry.entitlements.push({
      apiId: grant.apiId,
      source: "purchase",
      planId: null,
      planName: null,
      expiresAt: null,
      grantedAt: grant.grantedAt,
    });
  }

  const subs = await db
    .select({
      planId: subscriptions.planId,
      status: subscriptions.status,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      planName: plans.name,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, userId));

  const activePlans = subs.filter(
    (sub) =>
      sub.status === "active" &&
      sub.currentPeriodEnd.getTime() > Date.now() &&
      !sub.currentPeriodEnd.getTime(),
  );

  if (activePlans.length > 0) {
    const planIds = activePlans.map((sub) => sub.planId);
    const access = await db
      .select({ planId: planApiAccess.planId, apiId: planApiAccess.apiId })
      .from(planApiAccess)
      .where(inArray(planApiAccess.planId, planIds));

    for (const row of access) {
      const entry = result.get(row.apiId);
      if (!entry) continue;
      const sub = activePlans.find((s) => s.planId === row.planId);
      entry.entitlements.push({
        apiId: row.apiId,
        source: "plan",
        planId: row.planId,
        planName: sub?.planName ?? null,
        expiresAt: sub?.currentPeriodEnd ?? null,
        grantedAt: null,
      });
    }
  }

  for (const entry of result.values()) {
    entry.hasAccess = entry.entitlements.length > 0;
  }

  return result;
}

export type CustomerSubscription = {
  id: string;
  planId: string;
  planName: string;
  planSlug: string;
  tier: string;
  status: string;
  billingInterval: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  credits: number;
  requestQuota: number;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  daysRemaining: number;
  apiCount: number;
};

export async function listCustomerSubscriptions(
  userId: string,
): Promise<CustomerSubscription[]> {
  const rows = await db
    .select({
      id: subscriptions.id,
      planId: subscriptions.planId,
      status: subscriptions.status,
      billingInterval: subscriptions.billingInterval,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      planName: plans.name,
      planSlug: plans.slug,
      tier: plans.tier,
      credits: plans.credits,
      requestQuota: plans.requestQuota,
      priceMonthly: plans.priceMonthly,
      priceAnnual: plans.priceAnnual,
      currency: plans.currency,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, userId));

  const access = rows.length
    ? await db
        .select({
          planId: planApiAccess.planId,
          count: planApiAccess.apiId,
        })
        .from(planApiAccess)
        .where(
          inArray(
            planApiAccess.planId,
            rows.map((row) => row.planId),
          ),
        )
    : [];

  const counts = new Map<string, number>();
  for (const row of access) {
    counts.set(row.planId, (counts.get(row.planId) ?? 0) + 1);
  }

  return rows
    .map((row) => ({
      ...row,
      apiCount: counts.get(row.planId) ?? 0,
      daysRemaining: Math.max(
        0,
        Math.ceil(
          (row.currentPeriodEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
        ),
      ),
    }))
    .sort((a, b) => b.currentPeriodEnd.getTime() - a.currentPeriodEnd.getTime());
}

export async function listCustomerPurchases(userId: string) {
  const granted = await db
    .select({
      apiId: customerApiAccess.apiId,
      grantedAt: customerApiAccess.grantedAt,
      orderId: customerApiAccess.orderId,
    })
    .from(customerApiAccess)
    .where(eq(customerApiAccess.userId, userId));

  if (granted.length === 0) return [];

  const apis = await db
    .select()
    .from(apiCatalog)
    .where(
      inArray(
        apiCatalog.id,
        granted.map((row) => row.apiId),
      ),
    );

  const apisById = new Map(apis.map((api) => [api.id, api]));

  return granted.map((row) => ({
    ...row,
    api: apisById.get(row.apiId) ?? null,
  }));
}

/** APIs the customer can call right now, with the entitlement that grants it. */
export async function listCustomerApisForUser(userId: string) {
  const access = await resolveCustomerApis(userId);
  return [...access.values()]
    .filter((entry) => entry.hasAccess)
    .sort((a, b) => a.api.name.localeCompare(b.api.name));
}

export async function hasActiveSubscription(userId: string) {  const [row] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, "active"),
      ),
    )
    .limit(1);
  return Boolean(row);
}
