import { NextResponse } from "next/server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  apiCatalog,
  apiKeyApiAccess,
  apiUsageLogs,
  customerApiKeys,
} from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { generateApiKey } from "@/lib/api-keys";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const keys = await db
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
    })
    .from(customerApiKeys)
    .where(eq(customerApiKeys.userId, auth.session.userId))
    .orderBy(desc(customerApiKeys.createdAt));

  // Only the grants of this customer's own keys are loaded.
  const access =
    keys.length > 0
      ? await db
          .select()
          .from(apiKeyApiAccess)
          .where(
            inArray(
              apiKeyApiAccess.apiKeyId,
              keys.map((key) => key.id),
            ),
          )
      : [];

  const usableApis = await db
    .select({
      id: apiCatalog.id,
      name: apiCatalog.name,
      slug: apiCatalog.slug,
      category: apiCatalog.category,
      rateLimitPerMinute: apiCatalog.rateLimitPerMinute,
      monthlyQuota: apiCatalog.monthlyQuota,
    })
    .from(apiCatalog)
    .where(eq(apiCatalog.status, "active"));

  const usage = await db
    .select({
      apiKeyId: apiUsageLogs.apiKeyId,
      total: sql<number>`count(*)::int`,
    })
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, auth.session.userId))
    .groupBy(apiUsageLogs.apiKeyId);

  const data = keys.map((key) => ({
    ...key,
    apiIds: access.filter((row) => row.apiKeyId === key.id).map((row) => row.apiId),
    requests: usage.find((row) => row.apiKeyId === key.id)?.total ?? 0,
  }));

  return NextResponse.json({ data, apis: usableApis });
}

const createSchema = z.object({
  name: z.string().min(2).max(80),
  expiresAt: z.string().datetime().nullable().optional(),
  apiIds: z.array(z.string()).default([]),
  rateLimitPerMinute: z.number().int().min(1).max(100000).optional(),
  monthlyQuota: z.number().int().min(0).max(100000000).nullable().optional(),
});

export async function POST(request: Request) {
  const auth = await requireUserApi();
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

    const generated = generateApiKey("live");
    const [created] = await db
      .insert(customerApiKeys)
      .values({
        id: crypto.randomUUID(),
        userId: auth.session.userId,
        name: parsed.data.name,
        prefix: generated.prefix,
        keyHash: generated.hash,
        status: "active",
        rateLimitPerMinute: parsed.data.rateLimitPerMinute ?? 60,
        monthlyQuota: parsed.data.monthlyQuota ?? null,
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

const revokeSchema = z.object({ id: z.string().min(1) });

export async function DELETE(request: Request) {  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = revokeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 422 });
    }

    const [updated] = await db
      .update(customerApiKeys)
      .set({ status: "revoked", updatedAt: new Date() })
      .where(
        and(
          eq(customerApiKeys.id, parsed.data.id),
          eq(customerApiKeys.userId, auth.session.userId),
        ),
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "API key not found or not yours." },
        { status: 404 },
      );
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "apikey.revoke",
      entity: "customer_api_keys",
      entityId: parsed.data.id,
      severity: "critical",
    });

    return NextResponse.json({ data: { ...updated, keyHash: undefined } });
  } catch (error) {
    return serverError(error);
  }
}
