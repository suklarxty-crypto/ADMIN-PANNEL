import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  Coins,
  KeyRound,
  Package,
  Receipt,
  ShoppingBag,
  LifeBuoy,
  ArrowRight,
  Wallet,
} from "lucide-react";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";
import {
  apiUsageLogs,
  creditBalances,
  creditTransactions,
  customerApiKeys,
  orders,
  plans,
  subscriptions,
} from "@/lib/schema";
import { PageHeader, StatCard, ChartCard } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { RequestVolumeChart } from "@/components/admin/charts";
import { formatCurrency, formatDate, formatNumber, relativeTime } from "@/lib/utils";
import {
  listCustomerApisForUser,
} from "@/lib/access";
import { getWallet } from "@/lib/wallet";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  {
    href: "/dashboard/marketplace",
    label: "Browse marketplace",
    description: "Unlock a new API or upgrade your plan.",
    icon: ShoppingBag,
  },
  {
    href: "/dashboard/api-keys",
    label: "Manage API keys",
    description: "Create, rotate or revoke your gateway keys.",
    icon: KeyRound,
  },
  {
    href: "/dashboard/usage",
    label: "Check usage",
    description: "Inspect every request your account made.",
    icon: Activity,
  },
  {
    href: "/dashboard/support",
    label: "Get support",
    description: "Raise a ticket with the platform team.",
    icon: LifeBuoy,
  },
];

export default async function CustomerDashboardPage() {
  const session = await requireCustomer();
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

  const [creditsUsed] = await db
    .select({ value: sum(apiUsageLogs.creditsUsed) })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId));

  const [purchasedCount] = await db
    .select({ value: sql<number>`count(distinct ${orders.planId})` })
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.paymentStatus, "paid")));

  const activeSubs = await db
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      billingInterval: subscriptions.billingInterval,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      planName: plans.name,
      planId: subscriptions.planId,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt));

  const ownedApis = await listCustomerApisForUser(userId);
  const wallet = await getWallet(userId);

  const recentLogs = await db
    .select()
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(8);

  const recentOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(5);

  const recentCredits = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(5);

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

  const primarySub =
    activeSubs.find(
      (row) => row.status === "active" && row.currentPeriodEnd.getTime() > Date.now(),
    ) ?? activeSubs[0] ?? null;

  const expiringSoon = activeSubs.filter((row) => {
    if (row.status !== "active") return false;
    const days = (row.currentPeriodEnd.getTime() - Date.now()) / 86_400_000;
    return days > 0 && days <= 14;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.name.split(" ")[0]}`}
        description="Your API traffic, credits and subscription at a glance."
        actions={
          <Link
            href="/dashboard/api-keys"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            Manage API keys
          </Link>
        }
      />

      {expiringSoon.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-warning)]/40 bg-[rgba(245,158,11,0.08)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--color-muted)]">
            {expiringSoon.length === 1
              ? "One subscription expires within 14 days."
              : `${expiringSoon.length} subscriptions expire within 14 days.`}{" "}
            Renew now to keep your API access active.
          </p>
          <Link
            href="/dashboard/subscriptions"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[var(--color-warning)] px-3 text-xs font-medium text-black"
          >
            Renew subscription
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : null}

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
          hint={`${ownedApis.length} API(s) available`}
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
          label="Active plans"
          value={formatNumber(purchasedCount?.value ?? 0)}
          hint={
            primarySub
              ? `Renews ${relativeTime(primarySub.currentPeriodEnd)}`
              : "No active subscription"
          }
          icon={<Package className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Wallet balance"
          value={formatCurrency(wallet.balance / 100, "INR")}
          hint="Use it to pay for APIs"
          icon={<Wallet className="h-5 w-5" />}
          tone="info"
        />
      </div>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
          Quick actions
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-colors hover:border-[var(--color-primary)]/50"
            >
              <action.icon className="h-4 w-4 text-[var(--color-primary)]" />
              <p className="mt-3 text-xs font-semibold">{action.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-muted)]">
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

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
              <CardDescription className="mt-1">Current billing state</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {primarySub ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Plan</span>
                  <span className="text-xs font-medium">{primarySub.planName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Status</span>
                  <StatusBadge status={primarySub.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Interval</span>
                  <span className="text-xs capitalize">{primarySub.billingInterval}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--color-muted)]">Renews</span>
                  <span className="text-xs">{relativeTime(primarySub.currentPeriodEnd)}</span>
                </div>
                <Link
                  href="/dashboard/subscriptions"
                  className="block rounded-lg border border-[var(--color-border-strong)] px-3 py-2 text-center text-xs text-[var(--color-muted)] transition-colors hover:text-[var(--color-foreground)]"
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
                    href="/dashboard/marketplace"
                    className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    See plans
                  </Link>
                }
                className="border-none bg-transparent"
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>APIs you can call</CardTitle>
              <CardDescription className="mt-1">
                Included with your plan or purchased directly
              </CardDescription>
            </div>
            <Link
              href="/dashboard/apis"
              className="text-xs text-[var(--color-primary)] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {ownedApis.length === 0 ? (
              <EmptyState
                title="No API access yet"
                description="Purchase an API or subscribe to a plan to start calling the gateway."
                className="border-none bg-transparent"
                action={
                  <Link
                    href="/dashboard/marketplace"
                    className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Open marketplace
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {ownedApis.slice(0, 6).map((entry) => (
                  <li
                    key={entry.api.id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{entry.api.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                        GET /api/v1/{entry.api.slug}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] capitalize text-[var(--color-subtle)]">
                      {entry.entitlements[0]?.source ?? "purchase"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent transactions</CardTitle>
              <CardDescription className="mt-1">Your latest orders</CardDescription>
            </div>
            <Link
              href="/dashboard/orders"
              className="text-xs text-[var(--color-primary)] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentOrders.length === 0 ? (
              <EmptyState
                title="No transactions"
                description="Your purchases will appear here."
                className="border-none bg-transparent"
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentOrders.map((order) => (
                  <li
                    key={order.id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{order.productName}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                        {order.orderNumber} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={order.paymentStatus} />
                      <span className="text-xs font-semibold tabular-nums">
                        {formatCurrency(order.amount / 100, order.currency)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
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
                        {log.httpMethod} · {log.durationMs} ms · {log.creditsUsed} credit(s)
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

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Credit activity</CardTitle>
              <CardDescription className="mt-1">Grants and consumption</CardDescription>
            </div>
            <Link
              href="/dashboard/credits"
              className="text-xs text-[var(--color-primary)] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentCredits.length === 0 ? (
              <EmptyState
                title="No credit activity"
                description="Purchasing a plan grants credits that appear here."
                className="border-none bg-transparent"
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentCredits.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs">{tx.reason}</p>
                      <p className="mt-0.5 text-[11px] capitalize text-[var(--color-subtle)]">
                        {tx.type} · {relativeTime(tx.createdAt)}
                      </p>
                    </div>
                    <span
                      className={
                        tx.amount >= 0
                          ? "text-xs font-semibold tabular-nums text-[var(--color-success)]"
                          : "text-xs font-semibold tabular-nums text-[var(--color-danger)]"
                      }
                    >
                      {tx.amount >= 0 ? "+" : ""}
                      {tx.amount}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
