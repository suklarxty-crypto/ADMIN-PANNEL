import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog, orders, payments, plans } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";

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
    billingInterval: z.enum(["monthly", "annual"]).default("monthly"),
  })
  .refine((value) => value.planId || value.apiId, {
    message: "Provide either a planId or an apiId.",
    path: ["planId"],
  });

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

    const { planId, apiId } = parsed.data;

    let productName: string;
    let amount = 0;
    let currency = "USD";
    let resolvedPlanId: string | null = null;
    let resolvedApiId: string | null = null;

    if (planId) {
      const plan = await db.query.plans.findFirst({ where: eq(plans.id, planId) });
      if (!plan) {
        return NextResponse.json({ error: "Plan not found." }, { status: 404 });
      }
      if (plan.status !== "active") {
        return NextResponse.json(
          { error: "This plan is not currently available." },
          { status: 409 },
        );
      }
      amount =
        parsed.data.billingInterval === "annual"
          ? plan.priceAnnual
          : plan.priceMonthly;
      currency = plan.currency;
      productName = `${plan.name} (${parsed.data.billingInterval})`;
      resolvedPlanId = plan.id;
    } else {
      const api = await db.query.apiCatalog.findFirst({
        where: eq(apiCatalog.id, apiId as string),
      });
      if (!api) {
        return NextResponse.json({ error: "API not found." }, { status: 404 });
      }
      if (api.status !== "active") {
        return NextResponse.json(
          { error: "This API is not currently available." },
          { status: 409 },
        );
      }
      // Single-API access is priced from the API's credit cost.
      amount = api.creditCost * 100;
      productName = `API access — ${api.name}`;
      resolvedApiId = api.id;
    }

    const orderNumber = `ZAC-${Date.now().toString(36).toUpperCase()}-${Math.floor(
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
        amount,
        currency,
        paymentMethod: "sandbox",
        paymentStatus: "pending",
        orderStatus: "pending",
      })
      .returning();

    await db.insert(payments).values({
      id: crypto.randomUUID(),
      orderId: created.id,
      provider: "sandbox",
      amount,
      currency,
      status: "pending",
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
      metadata: { planId: resolvedPlanId, apiId: resolvedApiId, amount },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export { apiCatalog };
