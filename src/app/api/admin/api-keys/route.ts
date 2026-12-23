import { NextResponse } from "next/server";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiKeyApiAccess, customerApiKeys, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { generateApiKey } from "@/lib/api-keys";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  userId: z.string().min(1),
  name: z.string().min(2).max(80),
  rateLimitPerMinute: z.number().int().min(1).max(100000).default(60),
  monthlyQuota: z.number().int().min(0).nullable().default(null),
  expiresAt: z.string().datetime().nullable().default(null),
  apiIds: z.array(z.string()).default([]),
});

export async function GET(request: Request) {
  const auth = await requireModuleApi("api-keys");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (status && status !== "all") conditions.push(eq(customerApiKeys.status, status));
  if (search) {
    conditions.push(
      or(
        ilike(customerApiKeys.name, `%${search}%`),
        ilike(customerApiKeys.prefix, `%${search}%`),
        ilike(user.email, `%${search}%`),
        ilike(user.name, `%${search}%`),
      ),
    );
  }

  const rows = await db
    .select({
      id: customerApiKeys.id,
      name: customerApiKeys.name,
      prefix: customerApiKeys.prefix,
      status: customerApiKeys.status,
      rateLimitPerMinute: customerApiKeys.rateLimitPerMinute,
      monthlyQuota: customerApiKeys.monthlyQuota,
      expiresAt: customerApiKeys.expiresAt,
      lastUsedAt: customerApiKeys.lastUsedAt,
      createdAt: customerApiKeys.createdAt,
      userId: customerApiKeys.userId,
      userEmail: user.email,
      userName: user.name,
    })
    .from(customerApiKeys)
    .innerJoin(user, eq(user.id, customerApiKeys.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(customerApiKeys.createdAt));

  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("api-keys");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid API key request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const customer = await db.query.user.findFirst({
      where: eq(user.id, parsed.data.userId),
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const generated = generateApiKey("live");
    const [created] = await db
      .insert(customerApiKeys)
      .values({
        id: crypto.randomUUID(),
        userId: parsed.data.userId,
        name: parsed.data.name,
        prefix: generated.prefix,
        keyHash: generated.hash,
        status: "active",
        rateLimitPerMinute: parsed.data.rateLimitPerMinute,
        monthlyQuota: parsed.data.monthlyQuota,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      })
      .returning();

    if (parsed.data.apiIds.length > 0) {
      await db.insert(apiKeyApiAccess).values(
        parsed.data.apiIds.map((apiId) => ({
          id: crypto.randomUUID(),
          apiKeyId: created.id,
          apiId,
        })),
      );
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "apikey.create",
      entity: "customer_api_keys",
      entityId: created.id,
      metadata: { userId: parsed.data.userId },
      severity: "warning",
    });

    return NextResponse.json(
      { data: { ...created, keyHash: undefined }, secret: generated.raw },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}

const bulkSchema = z.object({
  ids: z.array(z.string()).min(1),
  action: z.enum(["revoke", "disable", "enable", "expire", "quota", "apis"]),
  value: z.union([z.string(), z.number(), z.array(z.string())]).optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("api-keys");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bulk operation.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { ids, action, value } = parsed.data;

    if (action === "quota") {
      const quota = Number(value);
      if (!Number.isFinite(quota) || quota < 0) {
        return NextResponse.json(
          { error: "Quota must be a non-negative number." },
          { status: 422 },
        );
      }
      await db
        .update(customerApiKeys)
        .set({ monthlyQuota: quota, updatedAt: new Date() })
        .where(inArray(customerApiKeys.id, ids));
    } else if (action === "expire") {
      const date = new Date(String(value ?? Date.now()));
      await db
        .update(customerApiKeys)
        .set({ expiresAt: date, updatedAt: new Date() })
        .where(inArray(customerApiKeys.id, ids));
    } else if (action === "apis") {
      const apiIds = (value as string[]) ?? [];
      await db.delete(apiKeyApiAccess).where(
        inArray(apiKeyApiAccess.apiKeyId, ids),
      );
      if (apiIds.length > 0) {
        await db.insert(apiKeyApiAccess).values(
          ids.flatMap((apiKeyId) =>
            apiIds.map((apiId) => ({
              id: crypto.randomUUID(),
              apiKeyId,
              apiId,
            })),
          ),
        );
      }
    } else {
      const status = action === "revoke" ? "revoked" : action === "disable" ? "disabled" : "active";
      await db
        .update(customerApiKeys)
        .set({ status, updatedAt: new Date() })
        .where(inArray(customerApiKeys.id, ids));
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: `apikey.bulk.${action}`,
      entity: "customer_api_keys",
      metadata: { ids, value },
      severity: action === "revoke" ? "critical" : "warning",
    });

    const updated = await db
      .select()
      .from(customerApiKeys)
      .where(inArray(customerApiKeys.id, ids));

    return NextResponse.json({ data: updated, count: updated.length });
  } catch (error) {
    return serverError(error);
  }
}
