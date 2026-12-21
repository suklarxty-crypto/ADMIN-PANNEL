import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { plans } from "@/lib/schema";
import { requireUserApi } from "@/lib/api";
import { evaluateCoupon, priceForApi } from "@/lib/pricing";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const schema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code.").max(64),
  planId: z.string().optional(),
  apiId: z.string().optional(),
  billingInterval: z.enum(["monthly", "annual", "custom"]).default("monthly"),
});

/**
 * Validates a coupon against the server-computed price. The client never
 * supplies an amount — the original price is resolved from the database.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 422 },
      );
    }

    let amount = 0;
    let currency = "USD";
    let resolvedPlanId: string | null = null;
    let resolvedApiId: string | null = null;

    if (parsed.data.planId) {
      const plan = await db.query.plans.findFirst({
        where: eq(plans.id, parsed.data.planId),
      });
      if (!plan) {
        return NextResponse.json({ error: "Plan not found." }, { status: 404 });
      }
      const base =
        parsed.data.billingInterval === "annual"
          ? plan.priceAnnual
          : parsed.data.billingInterval === "custom"
            ? (plan.priceCustom ?? plan.priceMonthly)
            : plan.priceMonthly;
      amount = Math.round(
        base * (1 - Math.min(100, Math.max(0, plan.discountPercent)) / 100),
      );
      currency = plan.currency;
      resolvedPlanId = plan.id;
    } else if (parsed.data.apiId) {
      const pricing = await priceForApi(parsed.data.apiId);
      if (!pricing) {
        return NextResponse.json({ error: "API not found." }, { status: 404 });
      }
      amount = pricing.amount;
      currency = pricing.currency;
      resolvedApiId = pricing.api.id;
    } else {
      return NextResponse.json(
        { error: "Select a plan or an API first." },
        { status: 422 },
      );
    }

    const result = await evaluateCoupon({
      code: parsed.data.code,
      amount,
      planId: resolvedPlanId,
      apiId: resolvedApiId,
      userId: auth.session.userId,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 422 });
    }

    return NextResponse.json({
      data: {
        code: result.coupon.code,
        type: result.coupon.type,
        value: result.coupon.value,
        originalAmount: amount,
        discount: result.discount,
        finalAmount: result.finalAmount,
        currency,
        expiresAt: result.coupon.expiresAt,
        terms: result.coupon.terms,
      },
    });
  } catch (error) {
    console.error("[customer.coupons]", error);
    return NextResponse.json(
      { error: "Could not validate this coupon." },
      { status: 500 },
    );
  }
}
