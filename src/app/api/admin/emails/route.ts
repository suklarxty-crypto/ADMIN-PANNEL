import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailLogs } from "@/lib/schema";
import { requireModuleApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("emails");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(emailLogs.to, `%${search}%`),
        ilike(emailLogs.subject, `%${search}%`),
        ilike(emailLogs.template, `%${search}%`),
      ),
    );
  }
  if (status && status !== "all") conditions.push(eq(emailLogs.status, status));

  const rows = await db
    .select()
    .from(emailLogs)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(emailLogs.createdAt))
    .limit(200);

  return NextResponse.json({ data: rows });
}
