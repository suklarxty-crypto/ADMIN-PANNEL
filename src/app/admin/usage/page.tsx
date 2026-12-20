import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatNumber, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Usage analytics" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Usage analytics"
        description="Per-request usage with credits charged, latency and outcome."
      />
      <ResourceManager
        endpoint="/api/admin/logs"
        title="usage record"
        serverSide
        pageSize={25}
        searchPlaceholder="Search endpoint, api or customer…"
        canCreate={false}
        canEdit={false}
        canDelete={false}
        columns={[
          {
            key: "apiSlug",
            label: "API",
            render: (row) => (
              <span className="font-mono text-[11px]">
                {String(row.apiSlug ?? row.endpoint)}
              </span>
            ),
          },
          {
            key: "userEmail",
            label: "Customer",
            render: (row) => (
              <span className="text-xs text-[var(--color-muted)]">
                {String(row.userEmail ?? "anonymous")}
              </span>
            ),
          },
          {
            key: "durationMs",
            label: "Latency",
            render: (row) => (
              <span className="text-xs tabular-nums">{Number(row.durationMs)} ms</span>
            ),
          },
          {
            key: "creditsUsed",
            label: "Credits",
            render: (row) => (
              <span className="text-xs tabular-nums">{Number(row.creditsUsed)}</span>
            ),
          },
          {
            key: "success",
            label: "Outcome",
            render: (row) => (
              <StatusBadge status={row.success ? "success" : "failed"} />
            ),
          },
          {
            key: "createdAt",
            label: "When",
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
