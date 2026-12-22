import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCatalog, apiPricing, customerApiLimits, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  apiId: z.string().min(1),
  pricePaise: z.number().int().min(0).max(100_000_00).optional(),
  currency: z.string().trim().length(3).optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  requestQuota: z.number().int().min(0).max(100_000_000).optional(),
  dailyLimit: z.number().int().min(0).max(10_000_000).optional(),
  monthlyLimit: z.number().int().min(0).max(100_000_000).optional(),
  status: z.enum(["active", "hidden"]).optional(),
});

const customerLimitSchema = z.object({
  userId: z.string().min(1),
  apiId: z.string().min(1),
  dailyLimit: z.number().int().min(0).max(10_000_000).optional().nullable(),
  monthlyLimit: z.number().int().min(0).max(100_000_000).optional().nullable(),
  requestQuota: z.number().int().min(0).max(100_000_000).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
});

/** Reads the pricing and limit configuration of every API. */
export async function GET() {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  try {
    const apis = await db
      .select({
        id: apiCatalog.id,
        name: apiCatalog.name,
        slug: apiCatalog.slug,
        category: apiCatalog.category,
        status: apiCatalog.status,
        monthlyQuota: apiCatalog.monthlyQuota,
      })
      .from(apiCatalog);

    const pricing = await db.select().from(apiPricing);
    const pricingMap = new Map(pricing.map((row) => [row.apiId, row]));

    const overrides = await db
      .select({
        id: customerApiLimits.id,
        userId: customerApiLimits.userId,
        apiId: customerApiLimits.apiId,
        dailyLimit: customerApiLimits.dailyLimit,
        monthlyLimit: customerApiLimits.monthlyLimit,
        requestQuota: customerApiLimits.requestQuota,
        note: customerApiLimits.note,
        customerName: user.name,
        customerEmail: user.email,
      })
      .from(customerApiLimits)
      .innerJoin(user, eq(user.id, customerApiLimits.userId));

    return NextResponse.json({
      data: {
        apis: apis.map((api) => {
          const row = pricingMap.get(api.id);
          return {
            ...api,
            pricing: row ?? null,
            pricePaise: row?.pricePaise ?? api.monthlyQuota ?? 0,
            requestQuota: row?.requestQuota ?? api.monthlyQuota ?? 0,
            dailyLimit: row?.dailyLimit ?? 0,
            monthlyLimit: row?.monthlyLimit ?? api.monthlyQuota ?? 0,
          };
        }),
        overrides,
      },
    });
  } catch (error) {
    return serverError(error);
  }
}

/** Updates the price and limits of an API. */
export async function PATCH(request: Request) {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid pricing update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { apiId, ...values } = parsed.data;
    const api = await db.query.apiCatalog.findFirst({
      where: eq(apiCatalog.id, apiId),
    });
    if (!api) {
      return NextResponse.json({ error: "API not found." }, { status: 404 });
    }

    const existing = await db.query.apiPricing.findFirst({
      where: eq(apiPricing.apiId, apiId),
    });

    const payload = {
      pricePaise: values.pricePaise ?? existing?.pricePaise ?? 0,
      currency: values.currency ?? existing?.currency ?? "INR",
      durationDays: values.durationDays ?? existing?.durationDays ?? 30,
      requestQuota: values.requestQuota ?? existing?.requestQuota ?? 10000,
      dailyLimit: values.dailyLimit ?? existing?.dailyLimit ?? 1000,
      monthlyLimit: values.monthlyLimit ?? existing?.monthlyLimit ?? 10000,
      status: values.status ?? existing?.status ?? "active",
    };

    let row;
    if (existing) {
      [row] = await db
        .update(apiPricing)
        .set({ ...payload, updatedAt: new Date() })
        .where(eq(apiPricing.apiId, apiId))
        .returning();
    } else {
      [row] = await db
        .insert(apiPricing)
        .values({ id: crypto.randomUUID(), apiId, ...payload })
        .returning();
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "pricing.update",
      entity: "api_pricing",
      entityId: row.id,
      metadata: payload,
    });

    return NextResponse.json({ data: row });
  } catch (error) {
    return serverError(error);
  }
}

/** Sets a customer-specific limit for an API. */
export async function POST(request: Request) {
  const auth = await requireModuleApi("pricing");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = customerLimitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid customer limit.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { userId, apiId, dailyLimit, monthlyLimit, requestQuota, note } =
      parsed.data;

    const customer = await db.query.user.findFirst({
      where: eq(user.id, userId),
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const existing = await db.query.customerApiLimits.findFirst({
      where: and(
        eq(customerApiLimits.userId, userId),
        eq(customerApiLimits.apiId, apiId),
      ),
    });

    let row;
    if (existing) {
      [row] = await db
        .update(customerApiLimits)
        .set({
          dailyLimit: dailyLimit ?? existing.dailyLimit,
          monthlyLimit: monthlyLimit ?? existing.monthlyLimit,
          requestQuota: requestQuota ?? existing.requestQuota,
          note: note ?? existing.note,
          updatedAt: new Date(),
        })
        .where(eq(customerApiLimits.id, existing.id))
        .returning();
    } else {
      [row] = await db
        .insert(customerApiLimits)
        .values({
          id: crypto.randomUUID(),
          userId,
          apiId,
          dailyLimit: dailyLimit ?? null,
          monthlyLimit: monthlyLimit ?? null,
          requestQuota: requestQuota ?? null,
          note: note ?? null,
        })
        .returning();
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "pricing.customer_limit",
      entity: "customer_api_limits",
      entityId: row.id,
      metadata: { userId, apiId },
    });

    return NextResponse.json({ data: row });
  } catch (error) {
    return serverError(error);
  }
}
