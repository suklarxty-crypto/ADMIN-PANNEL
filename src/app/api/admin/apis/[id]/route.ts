import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { callProvider, assertAllowedUpstream } from "@/lib/gateway";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().min(2).max(120).optional(),
  description: z.string().min(5).optional(),
  category: z.string().min(2).optional(),
  logo: z.string().nullable().optional(),
  baseUrl: z.string().url().optional(),
  endpoint: z.string().min(1).optional(),
  httpMethod: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  authType: z.string().min(2).optional(),
  requiredParams: z.array(z.any()).optional(),
  optionalParams: z.array(z.any()).optional(),
  requiredHeaders: z.array(z.any()).optional(),
  requestExample: z.string().nullable().optional(),
  responseExample: z.string().nullable().optional(),
  providerId: z.string().nullable().optional(),
  creditCost: z.number().int().min(0).max(10000).optional(),
  rateLimitPerMinute: z.number().int().min(1).max(100000).optional(),
  monthlyQuota: z.number().int().min(0).optional(),
  annualQuota: z.number().int().min(0).optional(),
  status: z.enum(["active", "disabled", "deprecated"]).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().nullable().optional(),
  documentation: z.string().nullable().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  const { id } = await params;
  const row = await db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.id, id),
  });
  if (!row) {
    return NextResponse.json({ error: "API not found." }, { status: 404 });
  }
  return NextResponse.json({ data: row });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid API definition.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [updated] = await db
      .update(apiCatalog)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(apiCatalog.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "API not found." }, { status: 404 });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "api.update",
      entity: "api_catalog",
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
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  const { id } = await params;
  const [deleted] = await db
    .delete(apiCatalog)
    .where(eq(apiCatalog.id, id))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "API not found." }, { status: 404 });
  }

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "api.delete",
    entity: "api_catalog",
    entityId: id,
    severity: "warning",
  });

  return NextResponse.json({ data: deleted });
}
