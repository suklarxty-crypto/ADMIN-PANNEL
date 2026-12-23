import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const source = await db.query.apiCatalog.findFirst({
      where: eq(apiCatalog.id, id),
    });
    if (!source) {
      return NextResponse.json({ error: "API not found." }, { status: 404 });
    }

    let slug = `${source.slug}-copy`;
    let counter = 2;
    while (
      await db.query.apiCatalog.findFirst({ where: eq(apiCatalog.slug, slug) })
    ) {
      slug = `${source.slug}-copy-${counter++}`;
    }

    const { id: _dropId, createdAt: _dropCreated, updatedAt: _dropUpdated, ...rest } =
      source;

    const [created] = await db
      .insert(apiCatalog)
      .values({
        ...rest,
        id: crypto.randomUUID(),
        slug: slugify(slug),
        name: `${source.name} (copy)`,
        status: "disabled",
        createdAt: undefined,
        updatedAt: undefined,
      })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "api.duplicate",
      entity: "api_catalog",
      entityId: created.id,
      metadata: { sourceId: id },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
