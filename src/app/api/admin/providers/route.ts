import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiProviders } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const providerSchema = z.object({
  name: z.string().min(2).max(120),
  type: z.string().min(2).default("http"),
  credentialReference: z.string().optional().nullable(),
  baseUrl: z.string().url(),
  authMethod: z.string().min(2).default("api_key"),
  status: z.enum(["active", "disabled", "error"]).default("active"),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(apiProviders.name, `%${search}%`),
        ilike(apiProviders.baseUrl, `%${search}%`),
      ),
    );
  }
  if (status && status !== "all") conditions.push(eq(apiProviders.status, status));

  const rows = await db
    .select()
    .from(apiProviders)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(apiProviders.updatedAt));

  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("providers");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = providerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid provider.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [existing] = await db
      .select({ id: apiProviders.id })
      .from(apiProviders)
      .where(eq(apiProviders.name, parsed.data.name))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: "A provider with that name already exists." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(apiProviders)
      .values({ id: crypto.randomUUID(), ...parsed.data })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "provider.create",
      entity: "api_providers",
      entityId: created.id,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
