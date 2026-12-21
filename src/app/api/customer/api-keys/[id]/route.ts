import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiKeyApiAccess, customerApiKeys } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(80).optional(),
  rateLimitPerMinute: z.number().int().min(1).max(100000).optional(),
  monthlyQuota: z.number().int().min(0).max(100000000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  apiIds: z.array(z.string()).optional(),
});

/** Updates a key's limits, name, expiry and API scope. */
export async function PATCH(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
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

    const updates: Partial<typeof customerApiKeys.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.rateLimitPerMinute !== undefined)
      updates.rateLimitPerMinute = parsed.data.rateLimitPerMinute;
    if (parsed.data.monthlyQuota !== undefined)
      updates.monthlyQuota = parsed.data.monthlyQuota;
    if (parsed.data.expiresAt !== undefined)
      updates.expiresAt = parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null;

    const [updated] = await db
      .update(customerApiKeys)
      .set(updates)
      .where(eq(customerApiKeys.id, existing.id))
      .returning();

    if (parsed.data.apiIds !== undefined) {
      await db.delete(apiKeyApiAccess).where(eq(apiKeyApiAccess.apiKeyId, existing.id));
      if (parsed.data.apiIds.length > 0) {
        await db.insert(apiKeyApiAccess).values(
          parsed.data.apiIds.map((apiId) => ({
            id: crypto.randomUUID(),
            apiKeyId: existing.id,
            apiId,
          })),
        );
      }
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "apikey.update",
      entity: "customer_api_keys",
      entityId: existing.id,
      severity: "warning",
    });

    return NextResponse.json({ data: { ...updated, keyHash: undefined } });
  } catch (error) {
    return serverError(error);
  }
}
