import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Notifications"
        description="In-app notifications delivered to customers and operators."
      />
      <ResourceManager
        endpoint="/api/admin/notifications"
        title="notification"
        serverSide
        searchPlaceholder="Search title or body…"
        filters={[
          {
            param: "type",
            label: "Type",
            options: [
              { label: "All types", value: "all" },
              { label: "Info", value: "info" },
              { label: "Success", value: "success" },
              { label: "Warning", value: "warning" },
              { label: "Error", value: "error" },
            ],
          },
          {
            param: "unread",
            label: "Read",
            options: [
              { label: "All notifications", value: "all" },
              { label: "Unread only", value: "true" },
            ],
          },
        ]}
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "body", label: "Message", type: "textarea", colSpan: 2, required: true },
          {
            name: "type",
            label: "Type",
            type: "select",
            options: [
              { label: "Info", value: "info" },
              { label: "Success", value: "success" },
              { label: "Warning", value: "warning" },
              { label: "Error", value: "error" },
            ],
            defaultValue: "info",
          },
        ]}
        createLabel="Send notification"
        emptyTitle="No notifications yet"
        columns={[
          { key: "title", label: "Title" },
          {
            key: "body",
            label: "Message",
            render: (row) => (
              <span className="text-xs text-[var(--color-muted)]">
                {String(row.body).slice(0, 70)}
              </span>
            ),
          },
          {
            key: "type",
            label: "Type",
            render: (row) => <StatusBadge status={String(row.type)} />,
          },
          {
            key: "read",
            label: "State",
            render: (row) => (
              <StatusBadge status={row.read ? "active" : "pending"} />
            ),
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
