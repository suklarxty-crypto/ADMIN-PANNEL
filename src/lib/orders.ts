import { and, eq } from "drizzle-orm";
import { db } from "./db";
import {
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
    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + 1);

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
        billingInterval:
          order.productName.includes("annual") ? "annual" : "monthly",
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
      });
    }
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
