import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Email center" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Email center"
        description="Every transactional email the platform attempted to deliver."
      />
      <ResourceManager
        endpoint="/api/admin/emails"
        title="email"
        serverSide
        searchPlaceholder="Search recipient or subject…"
        filters={[
          {
            param: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Sent", value: "sent" },
              { label: "Queued", value: "queued" },
              { label: "Logged", value: "logged" },
              { label: "Failed", value: "failed" },
            ],
          },
        ]}
        columns={[
          { key: "to", label: "Recipient" },
          { key: "subject", label: "Subject" },
          { key: "template", label: "Template" },
          {
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={String(row.status)} />,
          },
          {
            key: "createdAt",
            label: "Sent",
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
