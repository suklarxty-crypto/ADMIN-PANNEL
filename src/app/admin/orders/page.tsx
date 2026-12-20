import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Orders"
        description="Every customer order with payment state. Approve manual payments, cancel or refund."
      />
      <ResourceManager
        endpoint="/api/admin/orders"
        title="order"
        serverSide
        searchPlaceholder="Search order, customer or product…"
        filters={[
          {
            param: "paymentStatus",
            label: "Payment",
            options: [
              { label: "All payments", value: "all" },
              { label: "Pending", value: "pending" },
              { label: "Paid", value: "paid" },
              { label: "Failed", value: "failed" },
              { label: "Refunded", value: "refunded" },
            ],
          },
          {
            param: "orderStatus",
            label: "Order",
            options: [
              { label: "All orders", value: "all" },
              { label: "Pending", value: "pending" },
              { label: "Completed", value: "completed" },
              { label: "Cancelled", value: "cancelled" },
            ],
          },
        ]}
        columns={[
          { key: "orderNumber", label: "Order" },
          { key: "customerEmail", label: "Customer" },
          { key: "productName", label: "Product" },
          {
            key: "amount",
            label: "Amount",
            render: (row) => (
              <span className="text-xs tabular-nums">
                {formatCurrency(Number(row.amount), String(row.currency ?? "USD"))}
              </span>
            ),
          },
          {
            key: "paymentStatus",
            label: "Payment",
            render: (row) => <StatusBadge status={String(row.paymentStatus)} />,
          },
          {
            key: "orderStatus",
            label: "Order status",
            render: (row) => <StatusBadge status={String(row.orderStatus)} />,
          },
          {
            key: "createdAt",
            label: "Created",
            render: (row) => (
              <span className="text-xs text-[var(--color-subtle)]">
                {relativeTime(row.createdAt as string)}
              </span>
            ),
          },
        ]}
        actions={(row) => [
          {
            label: "Approve payment",
            onSelect: async () => {
              await fetch(`/api/admin/orders/${row.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "approve" }),
              });
            },
          },
          {
            label: "Extend subscription",
            onSelect: async () => {
              await fetch(`/api/admin/orders/${row.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "extend", extensionDays: 30 }),
              });
            },
          },
          {
            label: "Refund",
            destructive: true,
            onSelect: async () => {
              await fetch(`/api/admin/orders/${row.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "refund" }),
              });
            },
          },
        ]}
      />
    </div>
  );
}
