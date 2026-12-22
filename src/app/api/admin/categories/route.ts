import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCategories, apiCatalog } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes.")
    .optional(),
  description: z.string().trim().max(300).optional().nullable(),
  icon: z.string().trim().max(40).optional().nullable(),
  accent: z.string().trim().max(40).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

const updateSchema = createSchema.partial().extend({
  id: z.string().min(1),
  status: z.enum(["active", "hidden"]).optional(),
});

/**
 * Categories are managed as data so new categories can be added from the
 * admin panel without touching the frontend.
 */
export async function GET() {
  const auth = await requireModuleApi("categories");
  if (auth.response) return auth.response;

  try {
    const rows = await db
      .select()
      .from(apiCategories)
      .orderBy(asc(apiCategories.sortOrder), asc(apiCategories.name));

    const counts = await db
      .select({ category: apiCatalog.category, count: sql<number>`count(*)::int` })
      .from(apiCatalog)
      .groupBy(apiCatalog.category);

    const countMap = new Map(counts.map((row) => [row.category, row.count]));

    return NextResponse.json({
      data: rows.map((row) => ({
        ...row,
        apiCount: countMap.get(row.slug) ?? 0,
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("categories");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const data = parsed.data;
    const slug =
      data.slug ??
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const existing = await db.query.apiCategories.findFirst({
      where: eq(apiCategories.slug, slug),
    });
    if (existing) {
      return NextResponse.json(
        { error: "A category with this slug already exists." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(apiCategories)
      .values({
        id: crypto.randomUUID(),
        slug,
        name: data.name,
        description: data.description ?? null,
        icon: data.icon ?? null,
        accent: data.accent ?? null,
        sortOrder: data.sortOrder ?? 0,
        status: "active",
      })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "category.create",
      entity: "api_categories",
      entityId: created.id,
      metadata: { slug },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("categories");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { id, ...values } = parsed.data;
    const updates: Partial<typeof apiCategories.$inferInsert> = {
      updatedAt: new Date(),
    };
    for (const key of ["name", "description", "icon", "accent", "sortOrder", "status"] as const) {
      if (values[key] !== undefined) {
        Object.assign(updates, { [key]: values[key] });
      }
    }

    const [updated] = await db
      .update(apiCategories)
      .set(updates)
      .where(eq(apiCategories.id, id))
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "category.update",
      entity: "api_categories",
      entityId: id,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
