import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { coupons } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const couponSchema = z.object({
  code: z.string().min(3).max(48).transform((value) => value.trim().toUpperCase()),
  description: z.string().max(240).optional().nullable(),
  type: z.enum(["percent", "fixed"]).default("percent"),
  value: z.number().int().min(0).default(0),
  minAmount: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(0).nullish(),
  startsAt: z.coerce.date().nullish(),
  expiresAt: z.coerce.date().nullish(),
  usageLimit: z.number().int().min(1).nullish(),
  appliesTo: z.enum(["all", "plans", "apis"]).default("all"),
  planIds: z.array(z.string()).default([]),
  apiIds: z.array(z.string()).default([]),
  isPublic: z.boolean().default(false),
  terms: z.string().max(500).optional().nullable(),
  status: z.enum(["active", "disabled"]).default("active"),
});

export async function GET() {
  const auth = await requireModuleApi("coupons");
  if (auth.response) return auth.response;

  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("coupons");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coupon.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const data = parsed.data;
    const [existing] = await db
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, data.code))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: "A coupon with that code already exists." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(coupons)
      .values({ id: crypto.randomUUID(), ...data })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "coupon.create",
      entity: "coupons",
      entityId: created.id,
      metadata: { code: created.code },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
