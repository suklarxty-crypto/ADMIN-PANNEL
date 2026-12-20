import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Providers" };

const columns = [
  {
    key: "name",
    label: "Provider",
    render: (row: Record<string, unknown>) => (
      <div>
        <p className="text-xs font-medium">{String(row.name)}</p>
        <p className="text-[11px] text-[var(--color-subtle)]">
          {String(row.authMethod)}
        </p>
      </div>
    ),
  },
  {
    key: "baseUrl",
    label: "Base URL",
    render: (row: Record<string, unknown>) => (
      <span className="font-mono text-[11px] text-[var(--color-muted)]">
        {String(row.baseUrl)}
      </span>
    ),
  },
  {
    key: "credentialReference",
    label: "Credentials",
    render: (row: Record<string, unknown>) => (
      <span className="text-[11px] text-[var(--color-subtle)]">
        {row.credentialReference ? String(row.credentialReference) : "None"}
      </span>
    ),
  },
  {
    key: "lastSuccessAt",
    label: "Last success",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs text-[var(--color-subtle)]">
        {relativeTime(row.lastSuccessAt as string | null)}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    render: (row: Record<string, unknown>) => (
      <StatusBadge status={String(row.status)} />
    ),
  },
];

const fields = [
  { name: "name", label: "Name", type: "text" as const, required: true },
  { name: "baseUrl", label: "Base URL", type: "text" as const, required: true },
  {
    name: "authMethod",
    label: "Auth method",
    type: "select" as const,
    defaultValue: "api_key",
    options: [
      { label: "API key", value: "api_key" },
      { label: "Bearer token", value: "bearer" },
      { label: "Header", value: "header" },
      { label: "None", value: "none" },
    ],
  },
  {
    name: "type",
    label: "Type",
    type: "select" as const,
    defaultValue: "http",
    options: [
      { label: "HTTP", value: "http" },
      { label: "REST", value: "rest" },
      { label: "GraphQL", value: "graphql" },
    ],
  },
  {
    name: "status",
    label: "Status",
    type: "select" as const,
    defaultValue: "active",
    options: [
      { label: "Active", value: "active" },
      { label: "Disabled", value: "disabled" },
      { label: "Error", value: "error" },
    ],
  },
  {
    name: "credentialReference",
    label: "Credential reference",
    type: "text" as const,
    help: "Key used in Provider Secrets, e.g. github.token.",
  },
  { name: "notes", label: "Notes", type: "textarea" as const },
];

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Providers"
        description="Upstream services, connection status and credentials reference."
      />
      <ResourceManager
        endpoint="/api/admin/providers"
        title="provider"
        searchPlaceholder="Search providers…"
        fields={fields}
        createLabel="Add provider"
        emptyTitle="No provider yet"
        emptyDescription="Add the upstream providers your APIs depend on."
        columns={columns}
        toForm={(row) => ({
          name: row.name,
          baseUrl: row.baseUrl,
          authMethod: row.authMethod,
          type: row.type,
          status: row.status,
          credentialReference: row.credentialReference ?? "",
          notes: row.notes ?? "",
        })}
      />
    </div>
  );
}
