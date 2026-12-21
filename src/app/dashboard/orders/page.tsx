import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";
import { requireCustomer } from "@/lib/session";
import { OrdersView } from "@/components/customer/orders-view";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const session = await requireCustomer();

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.userId))
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return (
    <OrdersView
      rows={rows.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        productName: order.productName,
        amount: order.amount,
        currency: order.currency,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        notes: order.notes,
        createdAt: order.createdAt.toISOString(),
      }))}
    />
  );
}
