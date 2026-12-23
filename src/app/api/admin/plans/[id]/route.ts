import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { planApiAccess, plans } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  description: z.string().nullable().optional(),
  tier: z.enum(["starter", "pro", "enterprise"]).optional(),
  priceMonthly: z.number().int().min(0).optional(),
  priceAnnual: z.number().int().min(0).optional(),
  priceCustom: z.number().int().min(0).nullish(),
  durationDays: z.number().int().min(1).max(3650).nullish(),
  isPopular: z.boolean().optional(),
  currency: z.string().length(3).optional(),
  credits: z.number().int().min(0).optional(),
  requestQuota: z.number().int().min(0).optional(),
  discountPercent: z.number().int().min(0).max(100).optional(),
  features: z.array(z.string()).optional(),
  status: z.enum(["active", "disabled"]).optional(),
  sortOrder: z.number().int().optional(),
  apiIds: z.array(z.string()).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { apiIds, ...changes } = parsed.data;

    const [updated] = await db
      .update(plans)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(plans.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    if (apiIds) {
      await db.delete(planApiAccess).where(eq(planApiAccess.planId, id));
      if (apiIds.length > 0) {
        await db.insert(planApiAccess).values(
          apiIds.map((apiId) => ({
            id: crypto.randomUUID(),
            planId: id,
            apiId,
          })),
        );
      }
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "plan.update",
      entity: "plans",
      entityId: id,
      metadata: { changes: Object.keys(changes) },
    });

    return NextResponse.json({ data: { ...updated, apiIds: apiIds ?? undefined } });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  const { id } = await params;
  const [deleted] = await db.delete(plans).where(eq(plans.id, id)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Plan not found." }, { status: 404 });
  }

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "plan.delete",
    entity: "plans",
    entityId: id,
    severity: "warning",
  });

  return NextResponse.json({ data: deleted });
}
