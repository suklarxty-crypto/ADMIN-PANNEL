import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiUsageLogs } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 100), 500);
  const since = url.searchParams.get("since");

  const conditions = [eq(apiUsageLogs.userId, auth.session.userId)];
  if (since) {
    const date = new Date(since);
    if (!Number.isNaN(date.getTime())) {
      conditions.push(gte(apiUsageLogs.createdAt, date));
    }
  }

  const rows = await db
    .select()
    .from(apiUsageLogs)
    .where(and(...conditions))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(limit);

  const [totals] = await db
    .select({
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${apiUsageLogs.success})::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
      credits: sql<number>`coalesce(sum(${apiUsageLogs.creditsUsed}), 0)::int`,
      avgDuration: sql<number>`coalesce(avg(${apiUsageLogs.durationMs}), 0)::int`,
    })
    .from(apiUsageLogs)
    .where(and(...conditions));

  return NextResponse.json({ data: rows, totals });
}
