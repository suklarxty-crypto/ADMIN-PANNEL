import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";
import { getSessionInfo } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PayOrderButton } from "@/components/customer/pay-order-button";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const session = await getSessionInfo();
  if (!session) return null;

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.userId))
    .orderBy(desc(orders.createdAt))
    .limit(100);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        description="Every purchase you have made and its settlement status."
        actions={
          <Link
            href="/pricing"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
          >
            Browse plans
          </Link>
        }
      />

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Purchase a plan or request access to an API to see it here."
              className="border-none bg-transparent"
              action={
                <Link
                  href="/pricing"
                  className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                >
                  View plans
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {rows.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium">
                        {order.orderNumber}
                      </span>
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted)]">
                      {order.productName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                      {formatDateTime(order.createdAt)} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(order.amount / 100, order.currency)}
                    </span>
                    {order.paymentStatus === "pending" ? (
                      <PayOrderButton orderId={order.id} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
