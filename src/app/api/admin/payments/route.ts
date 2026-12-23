import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { orders, payments, plans, subscriptions, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("payments");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(payments.providerReference, `%${search}%`),
        ilike(user.email, `%${search}%`),
      ),
    );
  }
  if (status && status !== "all") conditions.push(eq(payments.status, status));

  const rows = await db
    .select({
      id: payments.id,
      orderId: payments.orderId,
      provider: payments.provider,
      providerReference: payments.providerReference,
      amount: payments.amount,
      currency: payments.currency,
      status: payments.status,
      createdAt: payments.createdAt,
      userEmail: user.email,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .innerJoin(user, eq(user.id, orders.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(payments.createdAt))
    .limit(200);

  return NextResponse.json({ data: rows });
}

const schema = z.object({
  subscriptionId: z.string().min(1),
  planId: z.string().optional(),
  status: z.enum(["active", "paused", "cancelled"]).optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("payments");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [updated] = await db
      .update(subscriptions)
      .set({
        status: parsed.data.status ?? "active",
        planId: parsed.data.planId,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.id, parsed.data.subscriptionId))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}

