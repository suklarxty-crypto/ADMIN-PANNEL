import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { z } from "zod";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { writeAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const apiSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).optional(),
  description: z.string().min(5),
  category: z.string().min(2).default("utility"),
  logo: z.string().optional().nullable(),
  baseUrl: z.string().url(),
  endpoint: z.string().min(1),
  httpMethod: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).default("GET"),
  authType: z.string().min(2).default("api_key"),
  requiredParams: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean().default(true), description: z.string().optional() })).default([]),
  optionalParams: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean().default(false), description: z.string().optional() })).default([]),
  requiredHeaders: z.array(z.object({ name: z.string(), value: z.string().optional(), description: z.string().optional() })).default([]),
  requestExample: z.string().optional().nullable(),
  responseExample: z.string().optional().nullable(),
  providerId: z.string().optional().nullable(),
  creditCost: z.number().int().min(0).max(10000).default(1),
  rateLimitPerMinute: z.number().int().min(1).max(100000).default(60),
  monthlyQuota: z.number().int().min(0).default(10000),
  annualQuota: z.number().int().min(0).default(120000),
  status: z.enum(["active", "disabled", "deprecated"]).default("active"),
  visibility: z.enum(["public", "private"]).default("public"),
  maintenanceMode: z.boolean().default(false),
  maintenanceMessage: z.string().optional().nullable(),
  documentation: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const category = url.searchParams.get("category");
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(apiCatalog.name, `%${search}%`),
        ilike(apiCatalog.slug, `%${search}%`),
        ilike(apiCatalog.description, `%${search}%`),
      ),
    );
  }
  if (category && category !== "all") conditions.push(eq(apiCatalog.category, category));
  if (status && status !== "all") conditions.push(eq(apiCatalog.status, status));

  const rows = await db
    .select()
    .from(apiCatalog)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(apiCatalog.updatedAt));

  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = apiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid API definition.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const slug = slugify(parsed.data.slug ?? parsed.data.name);
    const [existing] = await db
      .select({ id: apiCatalog.id })
      .from(apiCatalog)
      .where(eq(apiCatalog.slug, slug))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: `An API with the slug "${slug}" already exists.` },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(apiCatalog)
      .values({
        id: crypto.randomUUID(),
        ...parsed.data,
        slug,
        requiredParams: parsed.data.requiredParams as never,
        optionalParams: parsed.data.optionalParams as never,
        requiredHeaders: parsed.data.requiredHeaders as never,
      })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "api.create",
      entity: "api_catalog",
      entityId: created.id,
      metadata: { name: created.name, slug },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const ids = url.searchParams.get("ids")?.split(",").filter(Boolean) ?? [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "No APIs selected." }, { status: 400 });
  }

  const deleted = await db
    .delete(apiCatalog)
    .where(inArray(apiCatalog.id, ids))
    .returning({ id: apiCatalog.id });

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "api.delete",
    entity: "api_catalog",
    metadata: { ids: deleted.map((row) => row.id) },
    severity: "warning",
  });

  return NextResponse.json({ data: deleted, count: deleted.length });
}
