import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { adminIpAllowlist } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { addIpAllowlist, removeIpAllowlist } from "@/lib/security";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  ip: z.string().trim().min(3).max(64),
  label: z.string().trim().max(120).optional().nullable(),
  scope: z.enum(["all", "owner"]).default("all"),
});

/** The admin sign-in IP allowlist. */
export async function GET() {
  const auth = await requireModuleApi("ip-allowlist");
  if (auth.response) return auth.response;

  try {
    const rows = await db.select().from(adminIpAllowlist);
    return NextResponse.json({ data: rows });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("ip-allowlist");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid allowlist entry.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const existing = await db.query.adminIpAllowlist.findFirst({
      where: eq(adminIpAllowlist.ip, parsed.data.ip),
    });
    if (existing) {
      return NextResponse.json(
        { error: "This IP address is already on the list." },
        { status: 409 },
      );
    }

    const row = await addIpAllowlist({
      ip: parsed.data.ip,
      label: parsed.data.label ?? null,
      scope: parsed.data.scope,
      createdBy: auth.session.userId,
    });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "security.ip_allowlist_add",
      entity: "admin_ip_allowlist",
      entityId: row.id,
      metadata: { ip: parsed.data.ip, scope: parsed.data.scope },
      severity: "critical",
    });

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireModuleApi("ip-allowlist");
  if (auth.response) return auth.response;

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 422 });
    }

    await removeIpAllowlist(id);

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "security.ip_allowlist_remove",
      entity: "admin_ip_allowlist",
      entityId: id,
      severity: "critical",
    });

    return NextResponse.json({ data: { id, removed: true } });
  } catch (error) {
    return serverError(error);
  }
}
