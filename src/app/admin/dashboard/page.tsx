import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Boxes,
  Coins,
  Gauge,
  Server,
  ShieldAlert,
  Users,
  Wallet,
} from "lucide-react";
import { getDashboardStats } from "@/lib/stats";
import { db } from "@/lib/db";
import { eq, sql } from "drizzle-orm";
import { walletBalances, walletDeposits } from "@/lib/schema";
import { requireModule } from "@/lib/session";
import { PageHeader, StatCard, ChartCard } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/feedback";
import {
  CustomerGrowthChart,
  EndpointBar,
  RequestVolumeChart,
  RevenueChart,
  SubscriptionPie,
  TopApisBar,
} from "@/components/admin/charts";
import { formatCurrency, formatNumber, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin dashboard" };
export const dynamic = "force-dynamic";

const RANGE_OPTIONS = [
  { label: "Today", days: 1 },
  { label: "Yesterday", days: 2 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 12 months", days: 365 },
];

export default async function AdminDashboardPage() {
  await requireModule("dashboard");
  const stats = await getDashboardStats(30);
  const { metrics, charts } = stats;

  const [[pendingDeposits], [walletLiability], [approvedDeposits]] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(walletDeposits)
      .where(eq(walletDeposits.status, "pending")),
    db
      .select({ total: sql<number>`coalesce(sum(${walletBalances.balance}),0)::int` })
      .from(walletBalances),
    db
      .select({ total: sql<number>`coalesce(sum(${walletDeposits.amount}),0)::int` })
      .from(walletDeposits)
      .where(eq(walletDeposits.status, "approved")),
  ]);

  const successRate =
    metrics.totalRequests > 0
      ? ((metrics.totalRequests - metrics.failedRequests) /
          metrics.totalRequests) *
        100
      : 100;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Platform performance across APIs, revenue, customers and infrastructure."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {RANGE_OPTIONS.map((option) => (
              <Link
                key={option.days}
                href={`/admin/dashboard?range=${option.days}`}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--color-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-foreground)]"
              >
                {option.label}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatCurrency(metrics.totalRevenue, "USD", true)}
          hint={`${formatCurrency(metrics.revenueInRange, "USD", true)} in range`}
          icon={<Banknote className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Wallet liabilities"
          value={formatCurrency((walletLiability?.total ?? 0) / 100, "INR", true)}
          hint={`${pendingDeposits?.count ?? 0} deposit(s) pending`}
          icon={<Wallet className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Approved deposits"
          value={formatCurrency((approvedDeposits?.total ?? 0) / 100, "INR", true)}
          hint="Lifetime wallet top-ups"
          icon={<Coins className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Active users"
          value={formatNumber(metrics.activeUsers)}
          hint={`${formatNumber(metrics.totalUsers)} registered`}
          icon={<Users className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total orders"
          value={formatNumber(metrics.totalOrders)}
          hint={`${formatCurrency(metrics.revenueInRange, "USD", true)} in range`}
          icon={<Wallet className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label="API requests"
          value={formatNumber(metrics.totalRequests, true)}
          hint={`${formatNumber(metrics.requestsInRange)} in range`}
          icon={<Activity className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Active APIs"
          value={`${metrics.activeApis}/${metrics.totalApis}`}
          hint="catalog endpoints live"
          icon={<Boxes className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label="Subscriptions"
          value={formatNumber(metrics.activeSubscriptions)}
          hint={`${formatNumber(metrics.totalSubscriptions)} lifetime`}
          icon={<Gauge className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Failed requests"
          value={formatNumber(metrics.failedRequests)}
          hint={`${successRate.toFixed(1)}% success rate`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Credits consumed"
          value={formatNumber(metrics.creditsUsed, true)}
          hint={`${formatNumber(metrics.creditsOutstanding)} outstanding`}
          icon={<Coins className="h-5 w-5" />}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Monthly revenue"
          description="Paid order value by month"
          className="lg:col-span-2"
        >
          <RevenueChart data={charts.revenue} />
        </ChartCard>
        <ChartCard title="Subscription mix" description="Active plan distribution">
          <SubscriptionPie data={charts.subscriptions} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="API requests" description="Daily success and failure volume">
          <RequestVolumeChart data={charts.requests} />
        </ChartCard>
        <ChartCard title="New customer growth" description="Registrations per month">
          <CustomerGrowthChart data={charts.customers} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Most popular APIs" description="Requests per endpoint">
          <TopApisBar
            data={charts.topApis.map((row) => ({
              name: row.name ?? row.slug ?? "Unknown",
              requests: row.requests,
            }))}
          />
        </ChartCard>
        <ChartCard title="Usage by endpoint" description="Highest traffic paths">
          <EndpointBar data={charts.endpoints} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent orders</CardTitle>
              <CardDescription className="mt-1">
                Latest customer purchases
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/orders">
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {stats.recentOrders.length === 0 ? (
              <EmptyState
                title="No orders yet"
                description="Customer orders will appear here."
                className="m-4 border-none bg-transparent"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-muted)]">
                        {order.customerEmail}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {formatCurrency(order.amount, order.currency)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.paymentStatus} />
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-subtle)]">
                        {relativeTime(order.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent customers</CardTitle>
              <CardDescription className="mt-1">
                Latest registrations
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/customers">
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {stats.recentUsers.length === 0 ? (
              <EmptyState
                title="No customers yet"
                description="Registered customers will appear here."
                className="m-4 border-none bg-transparent"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentUsers.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="text-xs font-medium">{row.name}</p>
                        <p className="text-[11px] text-[var(--color-subtle)]">
                          {row.email}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={row.banned ? "suspended" : row.emailVerified ? "active" : "pending"}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-subtle)]">
                        {relativeTime(row.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Latest API requests</CardTitle>
              <CardDescription className="mt-1">
                Most recent gateway traffic
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/logs">
                Request logs <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {stats.latestRequests.length === 0 ? (
              <EmptyState
                title="No traffic recorded"
                description="Gateway requests will appear here once customers call your APIs."
                className="m-4 border-none bg-transparent"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Endpoint</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.latestRequests.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-mono text-xs">
                        {row.apiSlug ?? row.endpoint}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-muted)]">
                        {row.customerEmail ?? "anonymous"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={row.success ? "success" : "failed"}
                        />
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {row.durationMs} ms
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {row.creditsUsed}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-subtle)]">
                        {relativeTime(row.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <StatusRow
                label="PostgreSQL"
                value={stats.systemStatus.database}
                ok={stats.systemStatus.database === "operational"}
              />
              <StatusRow
                label="Firebase Storage"
                value={stats.systemStatus.storage}
                ok={stats.systemStatus.storage === "configured"}
              />
              <StatusRow
                label="Providers"
                value={`${stats.systemStatus.activeProviders}/${stats.systemStatus.providers} active`}
                ok={stats.systemStatus.activeProviders > 0}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[var(--color-warning)]" />
                <CardTitle>Security events</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats.securityEvents.length === 0 ? (
                <p className="text-xs text-[var(--color-subtle)]">
                  No warnings or critical events recorded.
                </p>
              ) : (
                stats.securityEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-2 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11px] text-[var(--color-foreground)]">
                        {event.action}
                      </p>
                      <p className="text-[10px] text-[var(--color-subtle)]">
                        {event.actorEmail ?? "system"} ·{" "}
                        {relativeTime(event.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={event.severity} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Provider status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.providers.length === 0 ? (
                <p className="text-xs text-[var(--color-subtle)]">
                  No providers configured yet.
                </p>
              ) : (
                stats.providers.map((provider) => (
                  <div
                    key={provider.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">
                        {provider.name}
                      </p>
                      <p className="text-[10px] text-[var(--color-subtle)]">
                        Last success {relativeTime(provider.lastSuccessAt)}
                      </p>
                    </div>
                    <StatusBadge status={provider.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatusRow({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
        <Server className="h-3.5 w-3.5 text-[var(--color-subtle)]" />
        {label}
      </span>
      <span
        className={
          ok
            ? "text-xs font-medium text-[var(--color-success)]"
            : "text-xs font-medium text-[var(--color-warning)]"
        }
      >
        {value}
      </span>
    </div>
  );
}
