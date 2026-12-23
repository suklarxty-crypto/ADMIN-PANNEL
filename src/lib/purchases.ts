import { and, eq } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import {
  apiCatalog,
  apiPricing,
  customerApiAccess,
  customerApiKeys,
  orders,
  plans,
  subscriptions,
} from "./schema";
import { generateApiKey } from "./api-keys";
import { spendWallet, getWallet } from "./wallet";
import { notify } from "./notifications";
import { writeAudit } from "./audit";
import { computePlanPricing, intervalDays, type BillingInterval } from "./pricing";
import { grantEntitlements } from "./limits";

export type PurchaseResult =
  | {
      ok: true;
      orderId: string;
      orderNumber: string;
      balance: number;
      apiKey?: { id: string; raw: string; prefix: string };
      subscriptionId?: string;
      apiId?: string;
      amount: number;
      currency: string;
      requestQuota: number;
      durationDays: number;
    }
  | { ok: false; reason: string; status: number };

/**
 * Buys an API or a plan with wallet balance.
 *
 * The wallet debit is the gate: it happens first and is guarded by
 * `balance >= amount`, so a purchase can never be provisioned without the
 * money and the balance can never go negative. The order row records what
 * was bought.
 */
export async function purchaseWithWallet(params: {
  userId: string;
  apiId?: string;
  planId?: string;
  billingInterval?: BillingInterval;
  apiKeyName?: string;
}): Promise<PurchaseResult> {
  const wallet = await getWallet(params.userId);

  let amount = 0;
  let currency = "INR";
  let durationDays = 30;
  let requestQuota = 0;
  let productName = "";
  let resolvedApiId: string | null = null;
  let resolvedPlanId: string | null = null;
  const interval: BillingInterval = params.billingInterval ?? "monthly";

  if (params.planId) {
    const plan = await db.query.plans.findFirst({
      where: eq(plans.id, params.planId),
    });
    if (!plan) return { ok: false, reason: "Plan not found.", status: 404 };
    if (plan.status !== "active") {
      return { ok: false, reason: "This plan is not currently available.", status: 409 };
    }
    const pricing = computePlanPricing(plan, interval);
    amount = pricing.finalAmount;
    currency = plan.currency;
    durationDays = pricing.durationDays;
    requestQuota = plan.requestQuota;
    productName = `${plan.name} (${interval})`;
    resolvedPlanId = plan.id;
  } else if (params.apiId) {
    const api = await db.query.apiCatalog.findFirst({
      where: eq(apiCatalog.id, params.apiId),
    });
    if (!api) return { ok: false, reason: "API not found.", status: 404 };
    if (api.status !== "active") {
      return { ok: false, reason: "This API is not currently available.", status: 409 };
    }
    const pricing = await db.query.apiPricing.findFirst({
      where: eq(apiPricing.apiId, api.id),
    });
    amount = pricing?.pricePaise ?? api.creditCost * 100;
    currency = pricing?.currency ?? "INR";
    durationDays = pricing?.durationDays ?? 30;
    requestQuota = pricing?.requestQuota ?? api.monthlyQuota;
    productName = `API access — ${api.name}`;
    resolvedApiId = api.id;
  } else {
    return { ok: false, reason: "Choose a plan or an API to purchase.", status: 422 };
  }

  if (amount < 0) amount = 0;

  // The wallet is denominated in INR paise only. Plans priced in another
  // currency cannot be paid from it without an FX conversion, so refuse
  // rather than silently treating foreign minor units as paise.
  if (currency !== "INR") {
    return {
      ok: false,
      reason: "Wallet payment is only available for INR-priced items.",
      status: 409,
    };
  }

  if (wallet.balance < amount) {
    return {
      ok: false,
      reason: `Insufficient wallet balance. Add ₹${((amount - wallet.balance) / 100).toFixed(2)} more to complete this purchase.`,
      status: 402,
    };
  }

  const orderNumber = `AAF-${Date.now().toString(36).toUpperCase()}-${Math.floor(
    Math.random() * 900 + 100,
  )}`;

  const spent = await spendWallet({
    userId: params.userId,
    amount,
    description: `Purchase — ${productName}`,
    referenceType: "orders",
  });
  if (!spent.ok) {
    return {
      ok: false,
      reason:
        spent.reason === "insufficient_balance"
          ? "Insufficient wallet balance for this purchase."
          : "This purchase could not be completed.",
      status: spent.reason === "insufficient_balance" ? 402 : 500,
    };
  }

  const [order] = await db
    .insert(orders)
    .values({
      id: crypto.randomUUID(),
      orderNumber,
      userId: params.userId,
      planId: resolvedPlanId,
      apiId: resolvedApiId,
      productName,
      amount,
      currency,
      paymentMethod: "wallet",
      paymentStatus: "paid",
      orderStatus: "completed",
      notes: JSON.stringify({
        originalAmount: amount,
        discount: 0,
        billingInterval: interval,
        durationDays,
        requestQuota,
      }),
    })
    .returning();

  let subscriptionId: string | undefined;

  if (resolvedPlanId) {
    const periodEnd = new Date();
    periodEnd.setDate(periodEnd.getDate() + durationDays);

    const existing = await db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.userId, params.userId),
        eq(subscriptions.planId, resolvedPlanId),
        eq(subscriptions.status, "active"),
      ),
    });

    if (existing) {
      await db
        .update(subscriptions)
        .set({ currentPeriodEnd: periodEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, existing.id));
      subscriptionId = existing.id;
    } else {
      const [sub] = await db
        .insert(subscriptions)
        .values({
          id: crypto.randomUUID(),
          userId: params.userId,
          planId: resolvedPlanId,
          status: "active",
          billingInterval: interval,
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
        })
        .returning();
      subscriptionId = sub.id;
    }
  }

  if (resolvedApiId) {
    await db
      .insert(customerApiAccess)
      .values({
        id: crypto.randomUUID(),
        userId: params.userId,
        apiId: resolvedApiId,
        orderId: order.id,
      })
      .onConflictDoNothing();
  }

  // Every purchase gets its own key so the customer can rotate or revoke it.
  const generated = generateApiKey("live");
  const [key] = await db
    .insert(customerApiKeys)
    .values({
      id: crypto.randomUUID(),
      userId: params.userId,
      name: params.apiKeyName ?? `${productName} key`,
      prefix: generated.prefix,
      keyHash: generated.hash,
      status: "active",
      rateLimitPerMinute: 60,
      monthlyQuota: requestQuota || null,
    })
    .returning();
  const apiKey = { id: key.id, raw: generated.raw, prefix: generated.prefix };

  await grantEntitlements(params.userId, {
    apiId: resolvedApiId,
    planId: resolvedPlanId,
    requestQuota,
    durationDays,
    orderId: order.id,
  });

  await notify({
    userId: params.userId,
    title: "Purchase confirmed",
    body: `${productName} is active. Your API key is ready in the API keys section.`,
    type: "success",
  });

  await writeAudit({
    actorId: params.userId,
    actorEmail: undefined,
    action: "purchase.wallet",
    entity: "orders",
    entityId: order.id,
    metadata: { orderNumber, amount, currency, apiId: resolvedApiId, planId: resolvedPlanId },
  });

  return {
    ok: true,
    orderId: order.id,
    orderNumber,
    balance: spent.balance,
    apiKey,
    subscriptionId,
    apiId: resolvedApiId ?? undefined,
    amount,
    currency,
    requestQuota,
    durationDays,
  };
}
