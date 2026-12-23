import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiProviders } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import {
  listProviderCredentialHints,
  testProviderConnection,
  upsertProviderCredential,
} from "@/lib/providers";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  type: z.string().min(2).optional(),
  credentialReference: z.string().nullable().optional(),
  baseUrl: z.string().url().optional(),
  authMethod: z.string().min(2).optional(),
  status: z.enum(["active", "disabled", "error"]).optional(),
  notes: z.string().nullable().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  const { id } = await params;
  const provider = await db.query.apiProviders.findFirst({
    where: eq(apiProviders.id, id),
  });
  if (!provider) {
    return NextResponse.json({ error: "Provider not found." }, { status: 404 });
  }
  const credentials = await listProviderCredentialHints(id);
  return NextResponse.json({ data: { ...provider, credentials } });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid provider.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [updated] = await db
      .update(apiProviders)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(apiProviders.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "provider.update",
      entity: "api_providers",
      entityId: id,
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
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  const { id } = await params;
  const [deleted] = await db
    .delete(apiProviders)
    .where(eq(apiProviders.id, id))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Provider not found." }, { status: 404 });
  }

  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "provider.delete",
    entity: "api_providers",
    entityId: id,
    severity: "warning",
  });

  return NextResponse.json({ data: deleted });
}

const credentialSchema = z.object({
  key: z.string().min(1).max(60),
  value: z.string().min(1),
  hint: z.string().max(120).optional().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const provider = await db.query.apiProviders.findFirst({
      where: eq(apiProviders.id, id),
    });
    if (!provider) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = credentialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid credential.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const saved = await upsertProviderCredential({
      providerId: id,
      key: parsed.data.key,
      value: parsed.data.value,
      hint: parsed.data.hint ?? null,
    });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "provider.credential.update",
      entity: "provider_credentials",
      entityId: saved.id,
      metadata: { providerId: id, key: parsed.data.key },
      severity: "warning",
    });

    const credentials = await listProviderCredentialHints(id);
    return NextResponse.json({ data: credentials });
  } catch (error) {
    return serverError(error);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  const { id } = await params;
  const result = await testProviderConnection(id);
  await writeAudit({
    actorId: auth.session.userId,
    actorEmail: auth.session.email,
    action: "provider.test",
    entity: "api_providers",
    entityId: id,
    severity: result.ok ? "info" : "warning",
    metadata: { ok: result.ok, message: result.message },
  });
  return NextResponse.json(result);
}
