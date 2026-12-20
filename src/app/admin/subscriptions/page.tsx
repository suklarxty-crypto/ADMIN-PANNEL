import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscriptions" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Subscriptions"
        description="Active and historical customer subscriptions."
      />
      <ResourceManager
        endpoint="/api/admin/subscriptions"
        title="subscription"
        serverSide
        searchPlaceholder="Search customer or plan…"
        filters={[
          {
            param: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Active", value: "active" },
              { label: "Paused", value: "paused" },
              { label: "Cancelled", value: "cancelled" },
            ],
          },
        ]}
        columns={[
          {
            key: "userEmail",
            label: "Customer",
            render: (row) => (
              <div>
                <p className="text-xs font-medium">{String(row.userName)}</p>
                <p className="text-[11px] text-[var(--color-subtle)]">
                  {String(row.userEmail)}
                </p>
              </div>
            ),
          },
          { key: "planName", label: "Plan" },
          {
            key: "billingInterval",
            label: "Billing",
            render: (row) => (
              <span className="text-xs capitalize text-[var(--color-muted)]">
                {String(row.billingInterval)}
              </span>
            ),
          },
          {
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={String(row.status)} />,
          },
          {
            key: "currentPeriodEnd",
            label: "Renews",
            render: (row) => (
              <span className="text-xs text-[var(--color-subtle)]">
                {formatDate(row.currentPeriodEnd as string)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
