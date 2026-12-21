"use client";

import { PageHeader } from "@/components/shared";
import { ResourceManager } from "@/components/admin/resource-manager";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";


const columns = [
  {
    key: "name",
    label: "Plan",
    render: (row: Record<string, unknown>) => (
      <div>
        <p className="text-xs font-medium capitalize">{String(row.name)}</p>
        <p className="text-[11px] text-[var(--color-subtle)]">
          {String(row.tier)} tier
        </p>
      </div>
    ),
  },
  {
    key: "priceMonthly",
    label: "Monthly",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {formatCurrency(Number(row.priceMonthly) / 100, String(row.currency))}
      </span>
    ),
  },
  {
    key: "priceAnnual",
    label: "Annual",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {formatCurrency(Number(row.priceAnnual) / 100, String(row.currency))}
      </span>
    ),
  },
  {
    key: "credits",
    label: "Credits",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {formatNumber(Number(row.credits))}
      </span>
    ),
  },
  {
    key: "requestQuota",
    label: "Quota",
    render: (row: Record<string, unknown>) => (
      <span className="text-xs tabular-nums">
        {formatNumber(Number(row.requestQuota))}
      </span>
    ),
  },
  {
    key: "apiIds",
    label: "APIs",
    render: (row: Record<string, unknown>) => {
      const ids = Array.isArray(row.apiIds) ? row.apiIds : [];
      return <span className="text-xs tabular-nums">{ids.length}</span>;
    },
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
  { name: "slug", label: "Slug", type: "text" as const },
  {
    name: "tier",
    label: "Tier",
    type: "select" as const,
    defaultValue: "starter",
    options: [
      { label: "Starter", value: "starter" },
      { label: "Pro", value: "pro" },
      { label: "Enterprise", value: "enterprise" },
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
  { name: "description", label: "Description", type: "textarea" as const },
  {
    name: "priceMonthly",
    label: "Monthly price (cents)",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "priceAnnual",
    label: "Annual price (cents)",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "credits",
    label: "Credits included",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "priceCustom",
    label: "Custom duration price (cents)",
    type: "number" as const,
    help: "Price for the custom billing interval below.",
  },
  {
    name: "durationDays",
    label: "Custom duration (days)",
    type: "number" as const,
    help: "Length of the custom billing period.",
  },
  {
    name: "isPopular",
    label: "Mark as popular",
    type: "checkbox" as const,
    help: "Highlights this plan on the pricing page.",
  },
  {
    name: "requestQuota",
    label: "Monthly request quota",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "discountPercent",
    label: "Annual discount %",
    type: "number" as const,
    defaultValue: 0,
  },
  {
    name: "sortOrder",
    label: "Sort order",
    type: "number" as const,
    defaultValue: 0,
  },
];

export function PlansManager() {
  return (
    <div>
      <PageHeader
        title="Plans"
        description="Pricing tiers, quotas and credits. Every price is stored in the database."
      />
      <ResourceManager
        endpoint="/api/admin/plans"
        title="plan"
        searchPlaceholder="Search plans…"
        fields={fields}
        createLabel="Create plan"
        emptyTitle="No plan yet"
        emptyDescription="Create the plans customers can subscribe to."
        columns={columns}
        toForm={(row) => ({
          name: row.name,
          slug: row.slug,
          tier: row.tier,
          status: row.status,
          description: row.description ?? "",
          priceMonthly: row.priceMonthly,
          priceAnnual: row.priceAnnual,
          priceCustom: row.priceCustom ?? "",
          durationDays: row.durationDays ?? "",
          isPopular: Boolean(row.isPopular),
          credits: row.credits,
          requestQuota: row.requestQuota,
          discountPercent: row.discountPercent,
          sortOrder: row.sortOrder,
        })}
      />
    </div>
  );
}
