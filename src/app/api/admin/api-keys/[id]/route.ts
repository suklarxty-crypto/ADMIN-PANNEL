import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { customerApiKeys } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { generateApiKey } from "@/lib/api-keys";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  status: z.enum(["active", "disabled", "revoked"]).optional(),
  rateLimitPerMinute: z.number().int().min(1).max(100000).optional(),
  monthlyQuota: z.number().int().min(0).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  rotate: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("api-keys");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid key update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { rotate, ...changes } = parsed.data;
    const patch: Record<string, unknown> = { ...changes, updatedAt: new Date() };
    if (changes.expiresAt !== undefined) {
      patch.expiresAt = changes.expiresAt ? new Date(changes.expiresAt) : null;
    }

    let secret: string | undefined;

    if (rotate) {
      const generated = generateApiKey("live");
      secret = generated.raw;
      patch.keyHash = generated.hash;
      patch.prefix = generated.prefix;
      patch.status = "active";
    }

    const [updated] = await db
      .update(customerApiKeys)
      .set(patch)
      .where(eq(customerApiKeys.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "API key not found." }, { status: 404 });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: rotate ? "apikey.rotate" : "apikey.update",
      entity: "customer_api_keys",
      entityId: id,
      severity: rotate ? "critical" : "warning",
    });

    return NextResponse.json({
      data: { ...updated, keyHash: undefined },
      secret,
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("api-keys");
  if (auth.response) return auth.response;

  const { id } = await params;
  const [deleted] = await db
    .delete(customerApiKeys)
    .where(eq(customerApiKeys.id, id))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "API key not found." }, { status: 404 });
  }

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "apikey.delete",
    entity: "customer_api_keys",
    entityId: id,
    severity: "critical",
  });

  return NextResponse.json({ data: deleted });
}
