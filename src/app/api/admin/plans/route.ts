import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { planApiAccess, plans } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const planSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  tier: z.enum(["starter", "pro", "enterprise"]).default("starter"),
  priceMonthly: z.number().int().min(0).default(0),
  priceAnnual: z.number().int().min(0).default(0),
  priceCustom: z.number().int().min(0).nullish(),
  durationDays: z.number().int().min(1).max(3650).nullish(),
  isPopular: z.boolean().default(false),
  currency: z.string().length(3).default("USD"),
  credits: z.number().int().min(0).default(0),
  requestQuota: z.number().int().min(0).default(0),
  discountPercent: z.number().int().min(0).max(100).default(0),
  features: z.array(z.string()).default([]),
  status: z.enum(["active", "disabled"]).default("active"),
  sortOrder: z.number().int().default(0),
  apiIds: z.array(z.string()).default([]),
});

export async function GET() {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  const rows = await db.select().from(plans).orderBy(asc(plans.sortOrder));
  const access = await db.select().from(planApiAccess);
  const withAccess = rows.map((plan) => ({
    ...plan,
    apiIds: access.filter((row) => row.planId === plan.id).map((row) => row.apiId),
  }));

  return NextResponse.json({ data: withAccess });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { apiIds, ...plan } = parsed.data;
    const slug = slugify(plan.slug ?? plan.name);

    const [existing] = await db
      .select({ id: plans.id })
      .from(plans)
      .where(eq(plans.slug, slug))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: "A plan with that slug already exists." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(plans)
      .values({ id: crypto.randomUUID(), ...plan, slug })
      .returning();

    if (apiIds.length > 0) {
      await db.insert(planApiAccess).values(
        apiIds.map((apiId) => ({
          id: crypto.randomUUID(),
          planId: created.id,
          apiId,
        })),
      );
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "plan.create",
      entity: "plans",
      entityId: created.id,
    });

    return NextResponse.json({ data: { ...created, apiIds } }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

