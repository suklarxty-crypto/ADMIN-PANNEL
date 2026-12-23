import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader, StatCard, ChartCard } from "@/components/shared";
import { getDashboardStats } from "@/lib/stats";
import {
  CustomerGrowthChart,
  EndpointBar,
  RequestVolumeChart,
  RevenueChart,
  SubscriptionPie,
  TopApisBar,
} from "@/components/admin/charts";
import { formatCurrency, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  await requireModule("analytics");
  const stats = await getDashboardStats(90);
  const { metrics, charts } = stats;

  const avgLatency = charts.requests.length
    ? charts.requests.reduce((sum, row) => sum + row.total, 0) /
      charts.requests.reduce((sum, row) => sum + row.total, 0)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Revenue, traffic and customer growth over the last 90 days."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue"
          value={formatCurrency(metrics.totalRevenue, "USD", true)}
          icon={<span className="text-sm font-bold">$</span>}
          tone="success"
        />
        <StatCard
          label="API requests"
          value={formatNumber(metrics.totalRequests, true)}
          hint={`${formatNumber(metrics.failedRequests)} failed`}
          icon={<span className="text-sm font-bold">#</span>}
          tone="primary"
        />
        <StatCard
          label="Active customers"
          value={formatNumber(metrics.activeUsers)}
          icon={<span className="text-sm font-bold">@</span>}
          tone="info"
        />
        <StatCard
          label="Credits consumed"
          value={formatNumber(metrics.creditsUsed, true)}
          icon={<span className="text-sm font-bold">C</span>}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Revenue by month"
          description="Paid order value"
          className="lg:col-span-2"
        >
          <RevenueChart data={charts.revenue} />
        </ChartCard>
        <ChartCard title="Plan mix" description="Active subscriptions">
          <SubscriptionPie data={charts.subscriptions} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Request volume" description="Daily success and failure">
          <RequestVolumeChart data={charts.requests} />
        </ChartCard>
        <ChartCard title="Customer growth" description="New accounts per month">
          <CustomerGrowthChart data={charts.customers} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Top APIs" description="Most requested endpoints">
          <TopApisBar
            data={charts.topApis.map((row) => ({
              name: row.name ?? row.slug ?? "Unknown",
              requests: row.requests,
            }))}
          />
        </ChartCard>
        <ChartCard title="Endpoint traffic" description="Highest volume paths">
          <EndpointBar data={charts.endpoints} />
        </ChartCard>
      </div>
    </div>
  );
}
