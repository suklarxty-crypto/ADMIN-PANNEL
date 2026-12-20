import type { Metadata } from "next";
import { PageHeader, ExportButton } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit logs" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Audit logs"
        description="An immutable trail of every privileged action taken in the control panel."
        actions={
          <ExportButton
            onClick={async () => {
              const response = await fetch("/api/admin/audit-logs?format=csv", {
                cache: "no-store",
              });
              const blob = await response.blob();
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `zenith-audit-logs-${Date.now()}.csv`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          />
        }
      />
      <ResourceManager
        endpoint="/api/admin/audit-logs"
        title="audit log"
        serverSide
        pageSize={25}
        searchPlaceholder="Search action, entity or actor…"
        filters={[
          {
            param: "severity",
            label: "Severity",
            options: [
              { label: "All severities", value: "all" },
              { label: "Info", value: "info" },
              { label: "Warning", value: "warning" },
              { label: "Critical", value: "critical" },
            ],
          },
        ]}
        columns={[
          { key: "action", label: "Action", render: (row) => <span className="font-mono text-[11px]">{String(row.action)}</span> },
          { key: "entity", label: "Entity" },
          { key: "actorEmail", label: "Actor", render: (row) => <span className="text-xs text-[var(--color-muted)]">{String(row.actorEmail ?? "system")}</span> },
          { key: "severity", label: "Severity", render: (row) => <StatusBadge status={String(row.severity)} /> },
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
