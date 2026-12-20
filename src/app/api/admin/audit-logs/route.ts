import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLogs, user } from "@/lib/schema";
import { requireAdminApi, toCsv } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const action = url.searchParams.get("action");
  const severity = url.searchParams.get("severity");
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.min(200, Math.max(1, Number(url.searchParams.get("pageSize") ?? 25)));

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(auditLogs.action, `%${search}%`),
        ilike(auditLogs.entity, `%${search}%`),
        ilike(auditLogs.actorEmail, `%${search}%`),
      ),
    );
  }
  if (action && action !== "all") conditions.push(eq(auditLogs.action, action));
  if (severity && severity !== "all") conditions.push(eq(auditLogs.severity, severity));

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: auditLogs.id,
      actorId: auditLogs.actorId,
      actorEmail: auditLogs.actorEmail,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      severity: auditLogs.severity,
      ipAddress: auditLogs.ipAddress,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [total] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(auditLogs)
    .where(where);

  if (url.searchParams.get("format") === "csv") {
    const csv = toCsv(
      rows.map((row) => ({
        ...row,
        metadata: row.metadata ? JSON.stringify(row.metadata) : null,
        createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
      })),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="zenith-audit-logs-${Date.now()}.csv"`,
      },
    });
  }

  const actions = await db
    .selectDistinct({ action: auditLogs.action })
    .from(auditLogs);

  return NextResponse.json({
    data: rows,
    total: total?.value ?? 0,
    page,
    pageSize,
    actions: actions.map((row) => row.action).sort(),
  });
}

export { user };
