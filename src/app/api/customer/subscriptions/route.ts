import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { plans, subscriptions } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const rows = await db
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      billingInterval: subscriptions.billingInterval,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      planId: subscriptions.planId,
      planName: plans.name,
      planTier: plans.tier,
      priceMonthly: plans.priceMonthly,
      priceAnnual: plans.priceAnnual,
      credits: plans.credits,
      requestQuota: plans.requestQuota,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, auth.session.userId))
    .orderBy(desc(subscriptions.createdAt));

  return NextResponse.json({ data: rows });
}

const cancelSchema = z.object({ id: z.string().min(1) });

export async function PATCH(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 422 });
    }

    const [updated] = await db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
      .where(
        and(
          eq(subscriptions.id, parsed.data.id),
          eq(subscriptions.userId, auth.session.userId),
        ),
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 },
      );
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "subscription.cancel_scheduled",
      entity: "subscriptions",
      entityId: parsed.data.id,
      severity: "warning",
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
