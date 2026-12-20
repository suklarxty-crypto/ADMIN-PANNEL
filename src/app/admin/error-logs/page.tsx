import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Error logs" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Error logs"
        description="Failed gateway requests with the error code and message returned to the customer."
      />
      <ResourceManager
        endpoint="/api/admin/logs"
        title="error log"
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
          {
            key: "errorCode",
            label: "Code",
            render: (row) => (
              <span className="font-mono text-[11px] text-[var(--color-danger)]">
                {String(row.errorCode ?? "—")}
              </span>
            ),
          },
          {
            key: "errorMessage",
            label: "Message",
            render: (row) => (
              <span className="text-xs text-[var(--color-muted)]">
                {String(row.errorMessage ?? "—").slice(0, 80)}
              </span>
            ),
          },
          {
            key: "statusCode",
            label: "Status",
            render: (row) => <StatusBadge status="failed" />,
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
