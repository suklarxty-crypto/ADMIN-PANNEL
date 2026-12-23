import { NextResponse } from "next/server";
import { and, count, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog, apiUsageLogs, user } from "@/lib/schema";
import { requireModuleApi, toCsv } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("usage");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const apiId = url.searchParams.get("apiId");
  const userId = url.searchParams.get("userId");
  const status = url.searchParams.get("status");
  const outcome = url.searchParams.get("outcome");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.min(
    200,
    Math.max(1, Number(url.searchParams.get("pageSize") ?? 25)),
  );

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(apiUsageLogs.requestId, `%${search}%`),
        ilike(apiUsageLogs.endpoint, `%${search}%`),
        ilike(apiUsageLogs.apiSlug, `%${search}%`),
        ilike(user.email, `%${search}%`),
      ),
    );
  }
  if (apiId && apiId !== "all") conditions.push(eq(apiUsageLogs.apiId, apiId));
  if (userId && userId !== "all") conditions.push(eq(apiUsageLogs.userId, userId));
  if (status && status !== "all") conditions.push(eq(apiUsageLogs.statusCode, Number(status)));
  if (outcome === "success") conditions.push(eq(apiUsageLogs.success, true));
  if (outcome === "failure") conditions.push(eq(apiUsageLogs.success, false));
  if (from) conditions.push(gte(apiUsageLogs.createdAt, new Date(from)));
  if (to) conditions.push(lte(apiUsageLogs.createdAt, new Date(to)));

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: apiUsageLogs.id,
      requestId: apiUsageLogs.requestId,
      apiSlug: apiUsageLogs.apiSlug,
      endpoint: apiUsageLogs.endpoint,
      httpMethod: apiUsageLogs.httpMethod,
      statusCode: apiUsageLogs.statusCode,
      success: apiUsageLogs.success,
      durationMs: apiUsageLogs.durationMs,
      creditsUsed: apiUsageLogs.creditsUsed,
      errorCode: apiUsageLogs.errorCode,
      errorMessage: apiUsageLogs.errorMessage,
      createdAt: apiUsageLogs.createdAt,
      userId: apiUsageLogs.userId,
      userEmail: user.email,
    })
    .from(apiUsageLogs)
    .leftJoin(user, eq(user.id, apiUsageLogs.userId))
    .where(where)
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [total] = await db
    .select({ value: count() })
    .from(apiUsageLogs)
    .leftJoin(user, eq(user.id, apiUsageLogs.userId))
    .where(where);

  if (url.searchParams.get("format") === "csv") {
    const csv = toCsv(
      rows.map((row) => ({
        ...row,
        createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
      })),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="zenith-request-logs-${Date.now()}.csv"`,
      },
    });
  }

  const apis = await db
    .select({ id: apiCatalog.id, name: apiCatalog.name, slug: apiCatalog.slug })
    .from(apiCatalog)
    .orderBy(apiCatalog.name);

  return NextResponse.json({
    data: rows,
    total: total?.value ?? 0,
    page,
    pageSize,
    apis,
  });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("usage");
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => ({}));
  const range = z
    .object({ days: z.number().int().min(1).max(365).default(30) })
    .safeParse(body);

  const days = range.success ? range.data.days : 30;
  const since = new Date(Date.now() - days * 86_400_000);

  const byDay = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${apiUsageLogs.createdAt}), 'YYYY-MM-DD')`,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${apiUsageLogs.success})::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
      credits: sql<number>`coalesce(sum(${apiUsageLogs.creditsUsed}), 0)::int`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, since))
    .groupBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`)
    .orderBy(sql`date_trunc('day', ${apiUsageLogs.createdAt})`);

  const byApi = await db
    .select({
      slug: apiUsageLogs.apiSlug,
      total: sql<number>`count(*)::int`,
      failed: sql<number>`count(*) filter (where not ${apiUsageLogs.success})::int`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, since))
    .groupBy(apiUsageLogs.apiSlug)
    .orderBy(desc(sql`count(*)`))
    .limit(12);

  return NextResponse.json({ data: { byDay, byApi } });
}
