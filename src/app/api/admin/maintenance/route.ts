import { NextResponse } from "next/server";
import { z } from "zod";
import { requireModuleApi, serverError } from "@/lib/api";
import { getMaintenance, saveMaintenance } from "@/lib/settings";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireModuleApi("maintenance");
  if (auth.response) return auth.response;
  return NextResponse.json({ data: await getMaintenance() });
}

const schema = z.object({
  enabled: z.boolean(),
  title: z.string().min(3).max(120),
  description: z.string().min(5).max(500),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  allowlistPaths: z.array(z.string()).default([]),
  endpointMessages: z.record(z.string(), z.string()).default({}),
});

export async function PUT(request: Request) {
  const auth = await requireModuleApi("maintenance");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid maintenance settings.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const saved = await saveMaintenance(
      {
        enabled: parsed.data.enabled,
        title: parsed.data.title,
        description: parsed.data.description,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
        allowlistPaths: parsed.data.allowlistPaths,
        endpointMessages: parsed.data.endpointMessages,
      },
      auth.session.userId,
    );

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: parsed.data.enabled
        ? "maintenance.enable"
        : "maintenance.disable",
      entity: "maintenance_settings",
      metadata: { enabled: parsed.data.enabled },
      severity: "warning",
    });

    return NextResponse.json({ data: saved });
  } catch (error) {
    return serverError(error);
  }
}
