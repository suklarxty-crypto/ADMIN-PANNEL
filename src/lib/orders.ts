import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import {
  coupons,
  customerApiAccess,
  orders,
  payments,
  plans,
  subscriptions,
  user,
} from "./schema";
import { grantCredits } from "./credits";
import { notify } from "./notifications";
import { sendEmail } from "./mail";

type OrderNotes = {
  originalAmount?: number;
  discount?: number;
  couponId?: string | null;
  couponCode?: string | null;
  billingInterval?: "monthly" | "annual" | "custom";
  durationDays?: number;
};

/** Order metadata is stored as a JSON string in `orders.notes`. */
function parseNotes(raw: string | null): OrderNotes {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as OrderNotes) : {};
  } catch {
    return {};
  }
}

/**
 * Marks an order as paid and provisions everything the customer bought:
 * plan credits, a subscription, or single-API access.
 */
export async function fulfillOrder(orderId: string) {
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, orderId),
  });
  if (!order) {
    throw new Error("Order not found.");
  }

  await db
    .update(orders)
    .set({
      paymentStatus: "paid",
      orderStatus: "completed",
      updatedAt: new Date(),
    })
    .where(eq(orders.id, orderId));

  await db
    .update(payments)
    .set({ status: "paid", updatedAt: new Date() })
    .where(eq(payments.orderId, orderId));

  const plan = order.planId
    ? await db.query.plans.findFirst({ where: eq(plans.id, order.planId) })
    : null;

  if (plan && plan.credits > 0) {
    await grantCredits(order.userId, plan.credits, {
      type: "purchase",
      reason: `Credits for plan ${plan.name} (order ${order.orderNumber})`,
      orderId: order.id,
    });
  }

  if (!plan && order.apiId) {
    await db
      .insert(customerApiAccess)
      .values({
        id: crypto.randomUUID(),
        userId: order.userId,
        apiId: order.apiId,
        orderId: order.id,
      })
      .onConflictDoNothing();
  }

  if (plan) {
    const notes = parseNotes(order.notes);
    const durationDays = notes.durationDays ?? 30;
    const periodEnd = new Date();
    periodEnd.setDate(periodEnd.getDate() + durationDays);

    const existing = await db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.userId, order.userId),
        eq(subscriptions.planId, plan.id),
        eq(subscriptions.status, "active"),
      ),
    });

    if (existing) {
      await db
        .update(subscriptions)
        .set({ currentPeriodEnd: periodEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, existing.id));
    } else {
      await db.insert(subscriptions).values({
        id: crypto.randomUUID(),
        userId: order.userId,
        planId: plan.id,
        status: "active",
        billingInterval: notes.billingInterval ?? "monthly",
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
      });
    }
  }

  const notes = parseNotes(order.notes);
  if (notes.couponId) {
    await db
      .update(coupons)
      .set({ usedCount: sql`${coupons.usedCount} + 1`, updatedAt: new Date() })
      .where(eq(coupons.id, notes.couponId));
  }

  await notify({
    userId: order.userId,
    title: "Payment confirmed",
    body: `Order ${order.orderNumber} has been confirmed.`,
    type: "success",
  });

  const buyer = await db.query.user.findFirst({
    where: eq(user.id, order.userId),
  });
  if (buyer?.email) {
    await sendEmail({
      to: buyer.email,
      subject: `Order ${order.orderNumber} confirmed`,
      template: "payment-confirmation",
    });
  }

  const [updated] = await db.select().from(orders).where(eq(orders.id, orderId));
  return updated;
}
