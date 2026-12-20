import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { fulfillOrder } from "@/lib/orders";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * Sandbox checkout. Completes the order immediately so the customer flow can
 * be exercised end to end without a live payment provider. A real
 * deployment replaces this with the provider's webhook callback.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;

    const order = await db.query.orders.findFirst({
      where: and(
        eq(orders.id, id),
        eq(orders.userId, auth.session.userId),
      ),
    });
    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 },
      );
    }
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ data: order });
    }

    const updated = await fulfillOrder(order.id);

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "order.pay",
      entity: "orders",
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, amount: order.amount },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
