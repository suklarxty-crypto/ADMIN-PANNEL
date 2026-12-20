import type { Metadata } from "next";
import { PageHeader, ExportButton } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Request logs" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Request logs"
        description="Every gateway request with latency, credits charged and outcome."
        actions={
          <ExportButton
            onClick={async () => {
              const response = await fetch("/api/admin/logs?format=csv", {
                cache: "no-store",
              });
              const blob = await response.blob();
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `zenith-request-logs-${Date.now()}.csv`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          />
        }
      />
      <ResourceManager
        endpoint="/api/admin/logs"
        title="request log"
        serverSide
        pageSize={25}
        searchPlaceholder="Search request id, endpoint or customer…"
        filters={[
          {
            param: "outcome",
            label: "Outcome",
            options: [
              { label: "All outcomes", value: "all" },
              { label: "Successful", value: "success" },
              { label: "Failed", value: "failure" },
            ],
          },
        ]}
        columns={[
          {
            key: "requestId",
            label: "Request",
            render: (row) => (
              <span className="font-mono text-[11px]">
                {String(row.requestId).slice(0, 12)}
              </span>
            ),
          },
          {
            key: "apiSlug",
            label: "API",
            render: (row) => (
              <span className="font-mono text-[11px]">{String(row.apiSlug ?? row.endpoint)}</span>
            ),
          },
          { key: "httpMethod", label: "Method" },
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
            key: "statusCode",
            label: "Status",
            render: (row) => (
              <StatusBadge
                status={row.success ? "success" : "failed"}
              />
            ),
          },
          {
            key: "durationMs",
            label: "Duration",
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
