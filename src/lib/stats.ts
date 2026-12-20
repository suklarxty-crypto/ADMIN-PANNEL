import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";
import { db } from "./db";
import {
  apiCatalog,
  apiProviders,
  apiUsageLogs,
  auditLogs,
  creditBalances,
  creditTransactions,
  orders,
  plans,
  subscriptions,
  user,
} from "./schema";
import { isStorageConfigured } from "./firebase-storage";

function monthsBack(count: number) {
  const now = new Date();
  const result: { key: string; label: string; start: Date; end: Date }[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
    );
    const end = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 1),
    );
    result.push({
      key: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}`,
      label: start.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
      start,
      end,
    });
  }
  return result;
}

export async function getDashboardStats(rangeDays = 30) {
  const since = new Date(Date.now() - rangeDays * 86_400_000);
  const monthBuckets = monthsBack(12);

  const [revenue] = await db
    .select({ value: sum(orders.amount) })
    .from(orders)
    .where(eq(orders.paymentStatus, "paid"));

  const [revenueRange] = await db
    .select({ value: sum(orders.amount) })
    .from(orders)
    .where(and(eq(orders.paymentStatus, "paid"), gte(orders.createdAt, since)));

  const [activeUsers] = await db
    .select({ value: count() })
    .from(user)
    .where(eq(user.banned, false));

  const [totalUsers] = await db.select({ value: count() }).from(user);

  const [totalOrders] = await db.select({ value: count() }).from(orders);

  const [totalRequests] = await db.select({ value: count() }).from(apiUsageLogs);

  const [requestsRange] = await db
    .select({ value: count() })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, since));

  const [activeApis] = await db
    .select({ value: count() })
    .from(apiCatalog)
    .where(eq(apiCatalog.status, "active"));

  const [totalApis] = await db.select({ value: count() }).from(apiCatalog);

  const [activeSubscriptions] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"));

  const [totalSubscriptions] = await db.select({ value: count() }).from(subscriptions);

  const [failedRequests] = await db
    .select({ value: count() })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.success, false));

  const [creditsUsed] = await db
    .select({ value: sum(creditTransactions.amount) })
    .from(creditTransactions)
    .where(sql`${creditTransactions.amount} < 0`);

  const [creditsOutstanding] = await db
    .select({ value: sum(creditBalances.balance) })
    .from(creditBalances);

  const revenueSeries = await Promise.all(
    monthBuckets.map(async (bucket) => {
      const [row] = await db
        .select({ value: sum(orders.amount) })
        .from(orders)
        .where(
          and(
            eq(orders.paymentStatus, "paid"),
            gte(orders.createdAt, bucket.start),
            sql`${orders.createdAt} < ${bucket.end}`,
          ),
        );
      return {
        key: bucket.key,
        label: bucket.label,
        value: Number(row?.value ?? 0),
      };
    }),
  );

  const customerSeries = await Promise.all(
    monthBuckets.map(async (bucket) => {
      const [row] = await db
        .select({ value: count() })
        .from(user)
        .where(
          and(
            gte(user.createdAt, bucket.start),
            sql`${user.createdAt} < ${bucket.end}`,
          ),
        );
      return { label: bucket.label, value: row?.value ?? 0 };
    }),
  );

  const requestSeries = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${apiUsageLogs.createdAt}), 'YYYY-MM-DD')`,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${apiUsageLogs.success})::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, since))
    .groupBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .orderBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`);

  const subscriptionDistribution = await db
    .select({
      name: plans.name,
      tier: plans.tier,
      value: sql<number>`count(${subscriptions.id})::int`,
    })
    .from(plans)
    .leftJoin(subscriptions, eq(subscriptions.planId, plans.id))
    .groupBy(plans.id)
    .orderBy(desc(sql`count(${subscriptions.id})`));

  const topApis = await db
    .select({
      slug: apiUsageLogs.apiSlug,
      name: apiCatalog.name,
      requests: sql<number>`count(*)::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
    })
    .from(apiUsageLogs)
    .leftJoin(apiCatalog, eq(apiCatalog.id, apiUsageLogs.apiId))
    .groupBy(apiUsageLogs.apiSlug, apiCatalog.name)
    .orderBy(desc(sql`count(*)`))
    .limit(8);

  const endpointUsage = await db
    .select({
      endpoint: apiUsageLogs.endpoint,
      requests: sql<number>`count(*)::int`,
    })
    .from(apiUsageLogs)
    .groupBy(apiUsageLogs.endpoint)
    .orderBy(desc(sql`count(*)`))
    .limit(8);

  const recentOrders = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      productName: orders.productName,
      amount: orders.amount,
      currency: orders.currency,
      paymentStatus: orders.paymentStatus,
      orderStatus: orders.orderStatus,
      createdAt: orders.createdAt,
      customerEmail: user.email,
    })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .orderBy(desc(orders.createdAt))
    .limit(8);

  const recentUsers = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      banned: user.banned,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(8);

  const latestRequests = await db
    .select({
      id: apiUsageLogs.id,
      requestId: apiUsageLogs.requestId,
      apiSlug: apiUsageLogs.apiSlug,
      endpoint: apiUsageLogs.endpoint,
      statusCode: apiUsageLogs.statusCode,
      success: apiUsageLogs.success,
      durationMs: apiUsageLogs.durationMs,
      creditsUsed: apiUsageLogs.creditsUsed,
      createdAt: apiUsageLogs.createdAt,
      customerEmail: user.email,
    })
    .from(apiUsageLogs)
    .leftJoin(user, eq(user.id, apiUsageLogs.userId))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(10);

  const securityEvents = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entity: auditLogs.entity,
      severity: auditLogs.severity,
      actorEmail: auditLogs.actorEmail,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(sql`${auditLogs.severity} in ('warning', 'critical')`)
    .orderBy(desc(auditLogs.createdAt))
    .limit(8);

  const providers = await db
    .select({
      id: apiProviders.id,
      name: apiProviders.name,
      status: apiProviders.status,
      lastTestedAt: apiProviders.lastTestedAt,
      lastSuccessAt: apiProviders.lastSuccessAt,
      lastError: apiProviders.lastError,
    })
    .from(apiProviders)
    .orderBy(apiProviders.name);

  const dbCheck = await db.execute<{ ok: number }>(sql`select 1 as ok`);

  return {
    metrics: {
      totalRevenue: Number(revenue?.value ?? 0),
      revenueInRange: Number(revenueRange?.value ?? 0),
      activeUsers: activeUsers?.value ?? 0,
      totalUsers: totalUsers?.value ?? 0,
      totalOrders: totalOrders?.value ?? 0,
      totalRequests: totalRequests?.value ?? 0,
      requestsInRange: requestsRange?.value ?? 0,
      activeApis: activeApis?.value ?? 0,
      totalApis: totalApis?.value ?? 0,
      activeSubscriptions: activeSubscriptions?.value ?? 0,
      totalSubscriptions: totalSubscriptions?.value ?? 0,
      failedRequests: failedRequests?.value ?? 0,
      creditsUsed: Math.abs(Number(creditsUsed?.value ?? 0)),
      creditsOutstanding: Number(creditsOutstanding?.value ?? 0),
    },
    charts: {
      revenue: revenueSeries,
      customers: customerSeries,
      requests: requestSeries,
      subscriptions: subscriptionDistribution,
      topApis,
      endpoints: endpointUsage,
    },
    recentOrders,
    recentUsers,
    latestRequests,
    securityEvents,
    providers,
    systemStatus: {
      database:
        ((dbCheck as unknown as { rows?: { ok: number }[] }).rows?.[0]?.ok === 1)
          ? "operational"
          : "degraded",
      storage: isStorageConfigured() ? "configured" : "not_configured",
      providers: providers.length,
      activeProviders: providers.filter((provider) => provider.status === "active").length,
    },
  };
}
