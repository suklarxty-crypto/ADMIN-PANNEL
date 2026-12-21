import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import {
  apiCatalog,
  coupons,
  planApiAccess,
  plans,
  type Coupon,
  type Plan,
} from "./schema";

export type BillingInterval = "monthly" | "annual" | "custom";

export type PlanPricing = {
  planId: string;
  planName: string;
  slug: string;
  tier: string;
  currency: string;
  interval: BillingInterval;
  originalAmount: number;
  planDiscountPercent: number;
  discountAmount: number;
  discountedAmount: number;
  finalAmount: number;
  durationDays: number;
  credits: number;
  requestQuota: number;
  features: string[];
  includedApiCount: number;
  includedApis: { id: string; name: string; slug: string; category: string }[];
  isPopular: boolean;
};

/** Days covered by a billing interval. */
export function intervalDays(interval: BillingInterval, plan?: Plan | null) {
  if (interval === "annual") return 365;
  if (interval === "custom") return plan?.durationDays ?? 30;
  return 30;
}

/**
 * Computes the price of a plan for a billing interval.
 * All amounts are in the currency's minor unit (e.g. cents).
 */
export function computePlanPricing(
  plan: Plan,
  interval: BillingInterval,
  includedApis: { id: string; name: string; slug: string; category: string }[] = [],
): PlanPricing {
  const base =
    interval === "annual"
      ? plan.priceAnnual
      : interval === "custom"
        ? (plan.priceCustom ?? plan.priceMonthly)
        : plan.priceMonthly;

  const originalAmount = Math.max(0, base);
  const planDiscountPercent = Math.min(100, Math.max(0, plan.discountPercent ?? 0));
  const discountAmount = Math.round((originalAmount * planDiscountPercent) / 100);
  const discountedAmount = Math.max(0, originalAmount - discountAmount);

  return {
    planId: plan.id,
    planName: plan.name,
    slug: plan.slug,
    tier: plan.tier,
    currency: plan.currency,
    interval,
    originalAmount,
    planDiscountPercent,
    discountAmount,
    discountedAmount,
    finalAmount: discountedAmount,
    durationDays: intervalDays(interval, plan),
    credits: plan.credits,
    requestQuota: plan.requestQuota,
    features: Array.isArray(plan.features) ? (plan.features as string[]) : [],
    includedApiCount: includedApis.length,
    includedApis,
    isPopular: plan.isPopular,
  };
}

export type CouponCheck =
  | { ok: true; coupon: Coupon; discount: number; finalAmount: number }
  | { ok: false; reason: string; discount: 0; finalAmount: number };

/**
 * Server-side coupon validation. Never trusts a client supplied discount.
 */
export async function evaluateCoupon(params: {
  code: string;
  amount: number;
  planId?: string | null;
  apiId?: string | null;
  userId?: string | null;
}): Promise<CouponCheck> {
  const code = params.code.trim().toUpperCase();
  const amount = Math.max(0, params.amount);

  const coupon = await db.query.coupons.findFirst({
    where: eq(coupons.code, code),
  });

  if (!coupon) return { ok: false, reason: "Coupon code not found.", discount: 0, finalAmount: amount };
  if (coupon.status !== "active")
    return { ok: false, reason: "This coupon is no longer active.", discount: 0, finalAmount: amount };
  if (coupon.startsAt && coupon.startsAt.getTime() > Date.now())
    return { ok: false, reason: "This coupon is not active yet.", discount: 0, finalAmount: amount };
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now())
    return { ok: false, reason: "This coupon has expired.", discount: 0, finalAmount: amount };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, reason: "This coupon has reached its usage limit.", discount: 0, finalAmount: amount };
  if (amount < (coupon.minAmount ?? 0))
    return {
      ok: false,
      reason: `This coupon requires a minimum order of ${(coupon.minAmount ?? 0) / 100}.`,
      discount: 0,
      finalAmount: amount,
    };

  const planIds = Array.isArray(coupon.planIds) ? (coupon.planIds as string[]) : [];
  const apiIds = Array.isArray(coupon.apiIds) ? (coupon.apiIds as string[]) : [];
  if (coupon.appliesTo === "plans" && params.planId && !planIds.includes(params.planId))
    return { ok: false, reason: "This coupon does not apply to the selected plan.", discount: 0, finalAmount: amount };
  if (coupon.appliesTo === "apis" && params.apiId && !apiIds.includes(params.apiId))
    return { ok: false, reason: "This coupon does not apply to the selected API.", discount: 0, finalAmount: amount };

  let discount = 0;
  if (coupon.type === "percent") {
    discount = Math.round((amount * Math.min(100, coupon.value)) / 100);
  } else {
    discount = coupon.value;
  }
  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Math.min(discount, amount);

  return { ok: true, coupon, discount, finalAmount: Math.max(0, amount - discount) };
}

/** Active, publicly visible coupons. Private customer coupons are never returned. */
export async function listPublicCoupons() {
  const now = new Date();
  return db
    .select()
    .from(coupons)
    .where(
      and(
        eq(coupons.isPublic, true),
        eq(coupons.status, "active"),
        sql`(${coupons.expiresAt} is null or ${coupons.expiresAt} > ${now})`,
      ),
    )
    .orderBy(asc(coupons.createdAt));
}

export type PublicPlan = PlanPricing & { plan: Plan };

export type PublicPlanCard = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  tier: string;
  currency: string;
  credits: number;
  requestQuota: number;
  features: string[];
  isPopular: boolean;
  includedApis: { id: string; name: string; slug: string; category: string }[];
  intervals: {
    monthly: PlanPricing;
    annual: PlanPricing;
    custom: PlanPricing | null;
  };
};

/** Plans priced for every supported billing interval, ready for the pricing UI. */
export async function listPlanCards(): Promise<PublicPlanCard[]> {
  const priced = await listPlans("monthly");

  return priced.map(({ plan, includedApis }) => ({
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description,
    tier: plan.tier,
    currency: plan.currency,
    credits: plan.credits,
    requestQuota: plan.requestQuota,
    features: Array.isArray(plan.features) ? (plan.features as string[]) : [],
    isPopular: plan.isPopular,
    includedApis,
    intervals: {
      monthly: computePlanPricing(plan, "monthly", includedApis),
      annual: computePlanPricing(plan, "annual", includedApis),
      custom:
        plan.priceCustom !== null && plan.priceCustom !== undefined
          ? computePlanPricing(plan, "custom", includedApis)
          : null,
    },
  }));
}


/** Loads active plans with their included APIs, priced for the given interval. */
export async function listPlans(
  interval: BillingInterval = "monthly",
): Promise<PublicPlan[]> {
  const rows = await db
    .select()
    .from(plans)
    .where(eq(plans.status, "active"))
    .orderBy(asc(plans.sortOrder));

  if (rows.length === 0) return [];

  const access = await db
    .select({
      planId: planApiAccess.planId,
      id: apiCatalog.id,
      name: apiCatalog.name,
      slug: apiCatalog.slug,
      category: apiCatalog.category,
    })
    .from(planApiAccess)
    .innerJoin(apiCatalog, eq(apiCatalog.id, planApiAccess.apiId))
    .where(inArray(planApiAccess.planId, rows.map((r) => r.id)));

  return rows.map((plan) => {
    const included = access.filter((row) => row.planId === plan.id);
    return { ...computePlanPricing(plan, interval, included), plan };
  });
}

/**
 * Cheapest plan that grants access to an API, plus the standalone price used
 * when a customer buys a single API without a plan.
 */
export async function priceForApi(apiId: string) {
  const api = await db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.id, apiId),
  });
  if (!api) return null;

  const access = await db
    .select({ planId: planApiAccess.planId })
    .from(planApiAccess)
    .where(eq(planApiAccess.apiId, apiId));

  const planRows = access.length
    ? await db
        .select()
        .from(plans)
        .where(
          and(inArray(plans.id, access.map((a) => a.planId)), eq(plans.status, "active")),
        )
        .orderBy(asc(plans.priceMonthly))
    : [];

  const plan = planRows[0] ?? null;
  const amount = plan
    ? computePlanPricing(plan, "monthly").finalAmount
    : api.creditCost * 100;

  return { api, plan, amount, currency: plan?.currency ?? "USD" };
}
