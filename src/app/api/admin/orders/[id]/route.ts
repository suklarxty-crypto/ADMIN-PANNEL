import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { orders, payments, subscriptions, customerApiAccess, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { fulfillOrder } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("orders");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const paymentStatus = url.searchParams.get("paymentStatus");
  const orderStatus = url.searchParams.get("orderStatus");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(orders.orderNumber, `%${search}%`),
        ilike(orders.productName, `%${search}%`),
        ilike(user.email, `%${search}%`),
      ),
    );
  }
  if (paymentStatus && paymentStatus !== "all")
    conditions.push(eq(orders.paymentStatus, paymentStatus));
  if (orderStatus && orderStatus !== "all")
    conditions.push(eq(orders.orderStatus, orderStatus));

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      productName: orders.productName,
      amount: orders.amount,
      currency: orders.currency,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      orderStatus: orders.orderStatus,
      createdAt: orders.createdAt,
      userId: orders.userId,
      userEmail: user.email,
      userName: user.name,
      planId: orders.planId,
    })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt));

  return NextResponse.json({ data: rows });
}

const actionSchema = z.object({
  action: z.enum([
    "approve",
    "cancel",
    "refund",
    "extend",
    "mark_paid",
  ]),
  reason: z.string().max(500).optional(),
  extensionDays: z.number().int().min(1).max(3650).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("orders");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order action.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const { action } = parsed.data;

    if (action === "cancel") {
      await db
        .update(orders)
        .set({ orderStatus: "cancelled", updatedAt: new Date() })
        .where(eq(orders.id, id));
    } else if (action === "refund") {
      await db
        .update(orders)
        .set({ paymentStatus: "refunded", orderStatus: "cancelled", updatedAt: new Date() })
        .where(eq(orders.id, id));
      await db
        .update(payments)
        .set({ status: "refunded", updatedAt: new Date() })
        .where(eq(payments.orderId, id));
    } else if (action === "approve" || action === "mark_paid") {
      await fulfillOrder(id);
    } else if (action === "extend") {
      const days = parsed.data.extensionDays ?? 30;
      const sub = await db.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.userId, order.userId),
          eq(subscriptions.status, "active"),
        ),
      });
      if (!sub) {
        return NextResponse.json(
          { error: "This customer has no active subscription to extend." },
          { status: 409 },
        );
      }
      const periodEnd = new Date(sub.currentPeriodEnd);
      periodEnd.setDate(periodEnd.getDate() + days);
      await db
        .update(subscriptions)
        .set({ currentPeriodEnd: periodEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, sub.id));
    }

    const [updated] = await db.select().from(orders).where(eq(orders.id, id));

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: `order.${action}`,
      entity: "orders",
      entityId: id,
      metadata: { reason: parsed.data.reason ?? null },
      severity: action === "refund" || action === "cancel" ? "warning" : "info",
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
