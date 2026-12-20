import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  Coins,
  KeyRound,
  Package,
  Receipt,
} from "lucide-react";
import { getSessionInfo } from "@/lib/session";
import { db } from "@/lib/db";
import { and, count, desc, distinct, eq, gte, sql, sum } from "drizzle-orm";
import {
  apiUsageLogs,
  customerApiKeys,
  creditBalances,
  orders,
  subscriptions,
} from "@/lib/schema";
import { PageHeader, StatCard, ChartCard } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { RequestVolumeChart } from "@/components/admin/charts";
import { formatNumber, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Customer dashboard" };
export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const session = await getSessionInfo();
  if (!session) return null;
  const userId = session.userId;

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [totalRequests] = await db
    .select({ value: count() })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId));

  const [monthRequests] = await db
    .select({ value: count() })
    .from(apiUsageLogs)
    .where(
      and(eq(apiUsageLogs.userId, userId), gte(apiUsageLogs.createdAt, monthStart)),
    );

  const [activeKeys] = await db
    .select({ value: count() })
    .from(customerApiKeys)
    .where(
      and(eq(customerApiKeys.userId, userId), eq(customerApiKeys.status, "active")),
    );

  const [balance] = await db
    .select({ value: creditBalances.balance })
    .from(creditBalances)
    .where(eq(creditBalances.userId, userId));

  const [purchased] = await db
    .select({ value: count(distinct(sql`${orders.planId}`)) })
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.paymentStatus, "paid")));

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(
      and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active")),
    )
    .limit(1);

  const [creditsUsed] = await db
    .select({ value: sum(apiUsageLogs.creditsUsed) })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId));

  const daily = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${apiUsageLogs.createdAt}), 'MM-DD')`,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${apiUsageLogs.success})::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
    })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId))
    .groupBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .orderBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .limit(30);

  const recentLogs = await db
    .select()
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(8);


  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.name.split(" ")[0]}`}
        description="Your API traffic, credits and subscription at a glance."
        actions={
          <Link
            href="/dashboard/api-keys"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
          >
            Manage API keys
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total requests"
          value={formatNumber(totalRequests?.value ?? 0)}
          hint={`${formatNumber(monthRequests?.value ?? 0)} this month`}
          icon={<Activity className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Active API keys"
          value={formatNumber(activeKeys?.value ?? 0)}
          icon={<KeyRound className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label="Remaining credits"
          value={formatNumber(balance?.value ?? 0)}
          hint={`${formatNumber(Number(creditsUsed?.value ?? 0))} consumed`}
          icon={<Coins className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Purchased plans"
          value={formatNumber(purchased?.value ?? 0)}
          hint={
            subscription
              ? `Renews ${relativeTime(subscription.currentPeriodEnd)}`
              : "No active subscription"
          }
          icon={<Package className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Your usage"
          description="Daily requests across every key"
          className="lg:col-span-2"
        >
          <RequestVolumeChart data={daily} />
        </ChartCard>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Subscription</CardTitle>
              <CardDescription className="mt-1">
                Current billing state
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {subscription ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Status</span>
                  <StatusBadge status={subscription.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Interval</span>
                  <span className="text-xs capitalize">
                    {subscription.billingInterval}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Renews</span>
                  <span className="text-xs">
                    {relativeTime(subscription.currentPeriodEnd)}
                  </span>
                </div>
                <Link
                  href="/dashboard/subscriptions"
                  className="block rounded-lg border border-[var(--color-border-strong)] px-3 py-2 text-center text-xs text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                >
                  Manage subscription
                </Link>
              </>
            ) : (
              <EmptyState
                title="No active subscription"
                description="Subscribe to a plan to unlock API access."
                icon={<Receipt className="h-5 w-5" />}
                action={
                  <Link
                    href="/pricing"
                    className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    See pricing
                  </Link>
                }
                className="border-none bg-transparent"
              />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription className="mt-1">
              Your most recent gateway requests
            </CardDescription>
          </div>
          <Link
            href="/dashboard/usage"
            className="text-xs text-[var(--color-primary)] hover:underline"
          >
            View all
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {recentLogs.length === 0 ? (
            <EmptyState
              title="No requests yet"
              description="Generate an API key and make your first call."
              className="border-none bg-transparent"
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs">
                      {log.apiSlug ?? log.endpoint}
                    </p>
                    <p className="text-[11px] text-[var(--color-subtle)]">
                      {log.httpMethod} · {log.durationMs} ms ·{" "}
                      {log.creditsUsed} credit(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={log.success ? "success" : "failed"} />
                    <span className="text-[11px] text-[var(--color-subtle)]">
                      {relativeTime(log.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
