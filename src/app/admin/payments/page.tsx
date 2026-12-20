import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Payments"
        description="Payment records linked to each order, including webhook signatures."
      />
      <ResourceManager
        endpoint="/api/admin/payments"
        title="payment"
        serverSide
        searchPlaceholder="Search reference or customer…"
        filters={[
          {
            param: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Pending", value: "pending" },
              { label: "Paid", value: "paid" },
              { label: "Failed", value: "failed" },
              { label: "Refunded", value: "refunded" },
            ],
          },
        ]}
        columns={[
          { key: "provider", label: "Provider" },
          {
            key: "providerReference",
            label: "Reference",
            render: (row) => (
              <span className="font-mono text-[11px]">
                {String(row.providerReference ?? "—")}
              </span>
            ),
          },
          { key: "userEmail", label: "Customer" },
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
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={String(row.status)} />,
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
      />
    </div>
  );
}
