import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "API endpoints" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="API endpoints"
        description="Every gateway route exposed to customers. Manage them in the API Catalog."
        actions={
          <Link
            href="/admin/apis"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
          >
            Manage in catalog
          </Link>
        }
      />
      <ResourceManager
        endpoint="/api/admin/apis"
        title="endpoint"
        serverSide
        canCreate={false}
        canEdit={false}
        canDelete={false}
        searchPlaceholder="Search endpoints…"
        columns={[
          {
            key: "name",
            label: "Endpoint",
            render: (row) => (
              <div>
                <p className="text-xs font-medium">{String(row.name)}</p>
                <p className="font-mono text-[10px] text-[var(--color-subtle)]">
                  /api/v1/{String(row.slug)}
                </p>
              </div>
            ),
          },
          {
            key: "httpMethod",
            label: "Method",
            render: (row) => (
              <span className="font-mono text-[11px]">{String(row.httpMethod)}</span>
            ),
          },
          {
            key: "category",
            label: "Category",
            render: (row) => (
              <span className="text-xs text-[var(--color-muted)]">
                {String(row.category)}
              </span>
            ),
          },
          {
            key: "creditCost",
            label: "Credits",
            render: (row) => (
              <span className="text-xs tabular-nums">{Number(row.creditCost)}</span>
            ),
          },
          {
            key: "rateLimitPerMinute",
            label: "Rate limit",
            render: (row) => (
              <span className="text-xs tabular-nums">
                {formatNumber(Number(row.rateLimitPerMinute))}/min
              </span>
            ),
          },
          {
            key: "monthlyQuota",
            label: "Quota",
            render: (row) => (
              <span className="text-xs tabular-nums">
                {formatNumber(Number(row.monthlyQuota))}
              </span>
            ),
          },
          {
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={String(row.status)} />,
          },
        ]}
      />
    </div>
  );
}
