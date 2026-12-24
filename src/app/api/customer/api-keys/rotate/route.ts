import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiKeyApiAccess, customerApiKeys } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { generateApiKey } from "@/lib/api-keys";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const rotateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(80).optional(),
});

/**
 * Rotates a key: the existing secret is revoked and a brand new secret is
 * issued. The new raw value is returned exactly once.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = rotateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [existing] = await db
      .select()
      .from(customerApiKeys)
      .where(
        and(
          eq(customerApiKeys.id, parsed.data.id),
          eq(customerApiKeys.userId, auth.session.userId),
        ),
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "API key not found or not yours." },
        { status: 404 },
      );
    }

    const generated = generateApiKey("live");

    await db
      .update(customerApiKeys)
      .set({ status: "revoked", updatedAt: new Date() })
      .where(eq(customerApiKeys.id, existing.id));

    const [created] = await db
      .insert(customerApiKeys)
      .values({
        id: crypto.randomUUID(),
        userId: auth.session.userId,
        name: parsed.data.name ?? existing.name,
        prefix: generated.prefix,
        keyHash: generated.hash,
        status: "active",
        rateLimitPerMinute: existing.rateLimitPerMinute,
        monthlyQuota: existing.monthlyQuota,
        expiresAt: existing.expiresAt,
      })
      .returning();

    // The rotated key inherits the API grants of the key it replaces,
    // otherwise the new secret would be useless (403 api_not_allowed).
    const grants = await db
      .select({ apiId: apiKeyApiAccess.apiId })
      .from(apiKeyApiAccess)
      .where(eq(apiKeyApiAccess.apiKeyId, existing.id));
    if (grants.length > 0) {
      await db.insert(apiKeyApiAccess).values(
        grants.map((grant) => ({
          id: crypto.randomUUID(),
          apiKeyId: created.id,
          apiId: grant.apiId,
        })),
      );
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "apikey.rotate",
      entity: "customer_api_keys",
      entityId: created.id,
      severity: "critical",
      metadata: { replacedKeyId: existing.id },
    });

    return NextResponse.json(
      { data: { ...created, keyHash: undefined }, secret: generated.raw },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}
