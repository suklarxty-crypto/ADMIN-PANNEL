import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCatalog, apiUsageLogs, creditBalances } from "@/lib/schema";
import { requireCustomer } from "@/lib/session";
import { PageHeader, StatCard, ChartCard } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { RequestVolumeChart } from "@/components/admin/charts";
import { UsageApiFilter } from "@/components/customer/usage-api-filter";
import { formatDateTime, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

const RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
];

export default async function CustomerUsagePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; api?: string }>;
}) {
  const session = await requireCustomer();
  const params = await searchParams;
  const days = Number(params.range ?? "30");
  const selectedRange = RANGES.find((range) => range.value === String(days)) ?? RANGES[1];
  const apiFilter = params.api ?? "all";

  const since = new Date();
  since.setDate(since.getDate() - days);

  const catalogue = await db
    .select({ id: apiCatalog.id, slug: apiCatalog.slug, name: apiCatalog.name })
    .from(apiCatalog)
    .where(eq(apiCatalog.status, "active"));

  const slugById = new Map(catalogue.map((api) => [api.id, api.slug]));
  const selectedApi = catalogue.find((api) => api.slug === apiFilter) ?? null;

  const baseConditions = [
    eq(apiUsageLogs.userId, session.userId),
    gte(apiUsageLogs.createdAt, since),
  ];
  if (selectedApi) baseConditions.push(eq(apiUsageLogs.apiId, selectedApi.id));

  const rows = await db
    .select()
    .from(apiUsageLogs)
    .where(and(...baseConditions))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(500);

  const total = rows.length;
  const failed = rows.filter((row) => !row.success).length;
  const succeeded = total - failed;
  const credits = rows.reduce((sum, row) => sum + row.creditsUsed, 0);
  const avgDuration = total
    ? Math.round(rows.reduce((sum, row) => sum + row.durationMs, 0) / total)
    : 0;

  const [balance] = await db
    .select({ value: creditBalances.balance })
    .from(creditBalances)
    .where(eq(creditBalances.userId, session.userId));

  const perApi = await db
    .select({
      apiId: apiUsageLogs.apiId,
      total: sql<number>`count(*)::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
      credits: sql<number>`coalesce(sum(${apiUsageLogs.creditsUsed}), 0)::int`,
    })
    .from(apiUsageLogs)
    .where(and(...baseConditions))
    .groupBy(apiUsageLogs.apiId)
    .orderBy(desc(sql`count(*)`));

  const daily = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${apiUsageLogs.createdAt}), 'MM-DD')`,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${apiUsageLogs.success})::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
    })
    .from(apiUsageLogs)
    .where(and(...baseConditions))
    .groupBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .orderBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .limit(60);

  const monthly = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${apiUsageLogs.createdAt}), 'Mon')`,
      total: sql<number>`count(*)::int`,
    })
    .from(apiUsageLogs)
    .where(and(...baseConditions))
    .groupBy(sql`date_trunc('month', ${apiUsageLogs.createdAt})`)
    .orderBy(sql`date_trunc('month', ${apiUsageLogs.createdAt})`)
    .limit(24);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Usage & analytics"
        description="Every request that passed through the gateway on your account."
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
              Period
            </span>
            {RANGES.map((range) => (
              <Link
                key={range.value}
                href={`/dashboard/usage?range=${range.value}${selectedApi ? `&api=${selectedApi.slug}` : ""}`}
                className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                  String(days) === range.value
                    ? "border-[var(--color-primary)] bg-[rgba(59,130,246,0.14)] text-[var(--color-foreground)]"
                    : "border-[var(--color-border-strong)] text-[var(--color-muted)] hover:border-[var(--color-primary)]/60"
                }`}
              >
                {range.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
              API
            </span>
            <UsageApiFilter
              apis={catalogue.map((api) => ({
                slug: api.slug,
                name: api.name,
              }))}
              current={apiFilter}
              days={days}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total requests"
          value={formatNumber(total)}
          hint={selectedRange.label}
          tone="primary"
        />
        <StatCard
          label="Successful"
          value={formatNumber(succeeded)}
          tone="success"
        />
        <StatCard
          label="Failed"
          value={formatNumber(failed)}
          tone={failed > 0 ? "danger" : "success"}
        />
        <StatCard
          label="Credits used"
          value={formatNumber(credits)}
          hint={`${formatNumber(balance?.value ?? 0)} remaining`}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Daily requests" description={`${selectedRange.label} by outcome`}>
          <RequestVolumeChart data={daily} />
        </ChartCard>
        <ChartCard title="Monthly requests" description="Totals per calendar month">
          <RequestVolumeChart
            data={monthly.map((row) => ({
              day: row.month,
              total: row.total,
              success: row.total,
              failed: 0,
            }))}
          />
        </ChartCard>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-[var(--color-border)] px-4 py-3">
            <h2 className="text-sm font-semibold">Usage by API</h2>
            <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
              Requests, failures and credits consumed per API.
            </p>
          </div>
          {perApi.length === 0 ? (
            <EmptyState
              title="No requests in this period"
              description="Call the gateway with one of your keys to populate this view."
              className="border-none bg-transparent"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[var(--color-border)]">
                  <tr>
                    {["API", "Requests", "Failed", "Credits"].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {perApi.map((row) => (
                    <tr key={row.apiId ?? "unknown"}>
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        {slugById.get(row.apiId ?? "") ?? row.apiId ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">{row.total}</td>
                      <td className="px-4 py-2.5 text-xs tabular-nums text-[var(--color-muted)]">
                        {row.failed}
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">{row.credits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-[var(--color-border)] px-4 py-3">
            <h2 className="text-sm font-semibold">Request history</h2>
            <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
              Average latency {avgDuration} ms · most recent {rows.length} entries
            </p>
          </div>
          {rows.length === 0 ? (
            <EmptyState
              title="No requests yet"
              description="Create an API key and call the gateway to populate this log."
              className="border-none bg-transparent"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[var(--color-border)]">
                  <tr>
                    {["Endpoint", "Status", "Latency", "Credits", "Request ID", "When"].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[11px]">
                          {row.apiSlug ?? row.endpoint}
                        </span>
                        <span className="ml-2 text-[10px] text-[var(--color-subtle)]">
                          {row.httpMethod}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={row.success ? "success" : "failed"} />
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">
                        {row.durationMs} ms
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">
                        {row.creditsUsed}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-[var(--color-subtle)]">
                        {row.requestId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-[var(--color-subtle)]">
                        {formatDateTime(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
