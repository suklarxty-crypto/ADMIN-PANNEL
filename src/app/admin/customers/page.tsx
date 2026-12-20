import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatNumber, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Customers"
        description="Accounts, credit balances, subscriptions and suspension status."
      />
      <ResourceManager
        endpoint="/api/admin/customers"
        title="customer"
        serverSide
        searchPlaceholder="Search name or email…"
        filters={[
          {
            param: "status",
            label: "Status",
            options: [
              { label: "All accounts", value: "all" },
              { label: "Active", value: "active" },
              { label: "Suspended", value: "banned" },
            ],
          },
        ]}
        columns={[
          {
            key: "email",
            label: "Customer",
            render: (row) => (
              <div>
                <p className="text-xs font-medium">{String(row.name)}</p>
                <p className="text-[11px] text-[var(--color-subtle)]">
                  {String(row.email)}
                </p>
              </div>
            ),
          },
          {
            key: "credits",
            label: "Credits",
            render: (row) => (
              <span className="text-xs tabular-nums">
                {formatNumber(Number(row.credits))}
              </span>
            ),
          },
          {
            key: "subscription",
            label: "Plan",
            render: (row) => {
              const sub = row.subscription as { status?: string } | null;
              return sub ? (
                <StatusBadge status={sub.status ?? "active"} />
              ) : (
                <span className="text-xs text-[var(--color-subtle)]">None</span>
              );
            },
          },
          {
            key: "banned",
            label: "Status",
            render: (row) => (
              <StatusBadge status={row.banned ? "suspended" : "active"} />
            ),
          },
          {
            key: "createdAt",
            label: "Joined",
            render: (row) => (
              <span className="text-xs text-[var(--color-subtle)]">
                {relativeTime(row.createdAt as string)}
              </span>
            ),
          },
        ]}
        actions={(row) => [
          {
            label: row.banned ? "Reinstate" : "Suspend",
            destructive: !row.banned,
            onSelect: async () => {
              await fetch("/api/admin/customers", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  userId: row.id,
                  banned: !row.banned,
                  banReason: "Suspended by administrator",
                }),
              });
            },
          },
        ]}
      />
    </div>
  );
}
