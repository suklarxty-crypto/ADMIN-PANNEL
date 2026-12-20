import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiUsageLogs } from "@/lib/schema";
import { getSessionInfo } from "@/lib/session";
import { PageHeader, StatCard } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

export default async function CustomerUsagePage() {
  const session = await getSessionInfo();
  if (!session) return null;

  const rows = await db
    .select()
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, session.userId))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(200);

  const total = rows.length;
  const failed = rows.filter((row) => !row.success).length;
  const credits = rows.reduce((sum, row) => sum + row.creditsUsed, 0);
  const avgDuration = total
    ? Math.round(rows.reduce((sum, row) => sum + row.durationMs, 0) / total)
    : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Usage"
        description="Every request that passed through the gateway on your account."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Requests"
          value={formatNumber(total)}
          hint="Most recent 200"
          tone="primary"
        />
        <StatCard
          label="Failures"
          value={formatNumber(failed)}
          tone={failed > 0 ? "danger" : "success"}
        />
        <StatCard
          label="Credits consumed"
          value={formatNumber(credits)}
          tone="warning"
        />
        <StatCard
          label="Average latency"
          value={`${avgDuration} ms`}
          tone="info"
        />
      </div>

      <Card>
        <CardContent className="p-0">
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
