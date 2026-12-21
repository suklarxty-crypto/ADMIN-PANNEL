"use client";

import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";


const columns = [
  {
    key: "code",
    label: "Code",
    render: (row: Record<string, unknown>) => (
      <div>
        <p className="font-mono text-xs font-medium">{String(row.code)}</p>
        {row.description ? (
          <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
            {String(row.description)}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    key: "type",
    label: "Discount",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {row.type === "percent"
          ? `${Number(row.value)}%`
          : formatCurrency(Number(row.value) / 100, "USD")}
      </span>
    ),
  },
  {
    key: "appliesTo",
    label: "Applies to",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs capitalize">{String(row.appliesTo)}</span>
    ),
  },
  {
    key: "isPublic",
    label: "Visibility",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs">{row.isPublic ? "Public" : "Private"}</span>
    ),
  },
  {
    key: "usage",
    label: "Used",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {Number(row.usedCount)} / {row.usageLimit ? String(row.usageLimit) : "∞"}
      </span>
    ),
  },
  {
    key: "expiresAt",
    label: "Expires",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs">
        {row.expiresAt ? formatDate(String(row.expiresAt)) : "Never"}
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
  { name: "code", label: "Code", type: "text" as const, required: true },
  { name: "description", label: "Description", type: "text" as const },
  {
    name: "type",
    label: "Type",
    type: "select" as const,
    defaultValue: "percent",
    options: [
      { label: "Percent", value: "percent" },
      { label: "Fixed amount", value: "fixed" },
    ],
  },
  {
    name: "value",
    label: "Value (percent or cents)",
    type: "number" as const,
    defaultValue: 10,
  },
  {
    name: "minAmount",
    label: "Minimum order (cents)",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "maxDiscount",
    label: "Maximum discount (cents)",
    type: "number" as const,
  },
  {
    name: "usageLimit",
    label: "Usage limit",
    type: "number" as const,
  },
  {
    name: "appliesTo",
    label: "Applies to",
    type: "select" as const,
    defaultValue: "all",
    options: [
      { label: "Everything", value: "all" },
      { label: "Plans only", value: "plans" },
      { label: "APIs only", value: "apis" },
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
    ],
  },
  { name: "isPublic", label: "Show on the public offers page", type: "checkbox" as const },
  { name: "terms", label: "Terms", type: "textarea" as const },
];

export function CouponsManager() {
  return (
    <div>
      <PageHeader
        title="Coupons"
        description="Discount codes. Values are validated and applied on the server during checkout."
      />
      <ResourceManager
        endpoint="/api/admin/coupons"
        title="coupon"
        searchPlaceholder="Search coupons…"
        fields={fields}
        createLabel="Create coupon"
        emptyTitle="No coupon yet"
        emptyDescription="Create a discount code to run a promotion."
        columns={columns}
        toForm={(row) => ({
          code: row.code,
          description: row.description ?? "",
          type: row.type,
          value: row.value,
          minAmount: row.minAmount,
          maxDiscount: row.maxDiscount ?? "",
          usageLimit: row.usageLimit ?? "",
          appliesTo: row.appliesTo,
          status: row.status,
          isPublic: Boolean(row.isPublic),
          terms: row.terms ?? "",
        })}
      />
    </div>
  );
}
