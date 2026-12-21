import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { orders, payments, plans } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { evaluateCoupon, priceForApi } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, auth.session.userId))
    .orderBy(desc(orders.createdAt))
    .limit(100);

  return NextResponse.json({ data: rows });
}

const createSchema = z
  .object({
    planId: z.string().min(1).optional(),
    apiId: z.string().min(1).optional(),
    billingInterval: z.enum(["monthly", "annual", "custom"]).default("monthly"),
    couponCode: z.string().trim().max(64).optional(),
  })
  .refine((value) => value.planId || value.apiId, {
    message: "Provide either a planId or an apiId.",
    path: ["planId"],
  });

/**
 * Creates an order. Prices are always resolved from the database — the client
 * never supplies an amount. Coupons are validated and applied server-side.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { planId, apiId, billingInterval, couponCode } = parsed.data;

    let productName: string;
    let amount = 0;
    let currency = "USD";
    let resolvedPlanId: string | null = null;
    let resolvedApiId: string | null = null;
    let durationDays = 30;

    if (planId) {
      const plan = await db.query.plans.findFirst({
        where: eq(plans.id, planId),
      });
      if (!plan) {
        return NextResponse.json({ error: "Plan not found." }, { status: 404 });
      }
      if (plan.status !== "active") {
        return NextResponse.json(
          { error: "This plan is not currently available." },
          { status: 409 },
        );
      }
      const base =
        billingInterval === "annual"
          ? plan.priceAnnual
          : billingInterval === "custom"
            ? (plan.priceCustom ?? plan.priceMonthly)
            : plan.priceMonthly;
      amount = Math.round(
        base * (1 - Math.min(100, Math.max(0, plan.discountPercent)) / 100),
      );
      currency = plan.currency;
      durationDays =
        billingInterval === "annual"
          ? 365
          : billingInterval === "custom"
            ? (plan.durationDays ?? 30)
            : 30;
      productName = `${plan.name} (${billingInterval})`;
      resolvedPlanId = plan.id;
    } else {
      const pricing = await priceForApi(apiId as string);
      if (!pricing) {
        return NextResponse.json({ error: "API not found." }, { status: 404 });
      }
      if (pricing.api.status !== "active") {
        return NextResponse.json(
          { error: "This API is not currently available." },
          { status: 409 },
        );
      }
      amount = pricing.amount;
      currency = pricing.currency;
      durationDays = 30;
      productName = `API access — ${pricing.api.name}`;
      resolvedApiId = pricing.api.id;
    }

    let discount = 0;
    let appliedCouponId: string | null = null;
    if (couponCode) {
      const check = await evaluateCoupon({
        code: couponCode,
        amount,
        planId: resolvedPlanId,
        apiId: resolvedApiId,
        userId: auth.session.userId,
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.reason }, { status: 422 });
      }
      discount = check.discount;
      appliedCouponId = check.coupon.id;
    }

    const finalAmount = Math.max(0, amount - discount);

    const orderNumber = `AAF-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      Math.random() * 900 + 100,
    )}`;
    const [created] = await db
      .insert(orders)
      .values({
        id: crypto.randomUUID(),
        orderNumber,
        userId: auth.session.userId,
        planId: resolvedPlanId,
        apiId: resolvedApiId,
        productName,
        amount: finalAmount,
        currency,
        paymentMethod: "sandbox",
        paymentStatus: "pending",
        orderStatus: "pending",
        notes: JSON.stringify({
          originalAmount: amount,
          discount,
          couponId: appliedCouponId,
          couponCode: couponCode?.toUpperCase() ?? null,
          billingInterval,
          durationDays,
        }),
      })
      .returning();

    await db.insert(payments).values({
      id: crypto.randomUUID(),
      orderId: created.id,
      provider: "sandbox",
      amount: finalAmount,
      currency,
      status: "pending",
      payload: { originalAmount: amount, discount },
    });

    await notify({
      userId: auth.session.userId,
      title: "Order created",
      body: `Order ${orderNumber} for ${productName} is awaiting payment.`,
      type: "info",
    });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "order.create",
      entity: "orders",
      entityId: created.id,
      metadata: { planId: resolvedPlanId, apiId: resolvedApiId, amount: finalAmount },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
