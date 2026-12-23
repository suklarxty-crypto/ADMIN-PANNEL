import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { coupons } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  description: z.string().max(240).nullish(),
  type: z.enum(["percent", "fixed"]).optional(),
  value: z.number().int().min(0).optional(),
  minAmount: z.number().int().min(0).optional(),
  maxDiscount: z.number().int().min(0).nullish(),
  startsAt: z.coerce.date().nullish(),
  expiresAt: z.coerce.date().nullish(),
  usageLimit: z.number().int().min(1).nullish(),
  appliesTo: z.enum(["all", "plans", "apis"]).optional(),
  planIds: z.array(z.string()).optional(),
  apiIds: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
  terms: z.string().max(500).nullish(),
  status: z.enum(["active", "disabled"]).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("coupons");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coupon update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [updated] = await db
      .update(coupons)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(coupons.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "coupon.update",
      entity: "coupons",
      entityId: id,
      metadata: { changes: Object.keys(parsed.data) },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("coupons");
  if (auth.response) return auth.response;

  const { id } = await params;
  const [deleted] = await db.delete(coupons).where(eq(coupons.id, id)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "coupon.delete",
    entity: "coupons",
    entityId: id,
    severity: "warning",
  });

  return NextResponse.json({ data: deleted });
}
