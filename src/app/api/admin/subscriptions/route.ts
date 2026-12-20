import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { plans, subscriptions, user } from "@/lib/schema";
import { requireAdminApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(user.email, `%${search}%`),
        ilike(plans.name, `%${search}%`),
      ),
    );
  }
  if (status && status !== "all") conditions.push(eq(subscriptions.status, status));

  const rows = await db
    .select({
      id: subscriptions.id,
      userId: subscriptions.userId,
      userEmail: user.email,
      userName: user.name,
      planId: subscriptions.planId,
      planName: plans.name,
      status: subscriptions.status,
      billingInterval: subscriptions.billingInterval,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      createdAt: subscriptions.createdAt,
    })
    .from(subscriptions)
    .innerJoin(user, eq(user.id, subscriptions.userId))
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(subscriptions.createdAt))
    .limit(200);

  return NextResponse.json({ data: rows });
}

export { serverError, z };
