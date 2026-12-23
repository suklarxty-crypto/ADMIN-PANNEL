import { NextResponse } from "next/server";
import { z } from "zod";
import { requireModuleApi, serverError } from "@/lib/api";
import { getSetting, setSetting } from "@/lib/settings";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const KEYS = [
  "platform.name",
  "platform.supportEmail",
  "platform.maintenance",
  "billing.currency",
  "credits.defaultGrant",
  "security.rateLimitPerMinute",
  "security.loginMaxAttempts",
  "notifications.quotaWarningThreshold",
] as const;

export async function GET() {
  const auth = await requireModuleApi("settings");
  if (auth.response) return auth.response;

  const entries = await Promise.all(
    KEYS.map(async (key) => ({
      key,
      value: await getSetting<unknown>(key, null),
    })),
  );

  return NextResponse.json({ data: entries });
}

const schema = z.object({
  key: z.string().min(1).max(120),
  value: z.unknown(),
  description: z.string().max(300).optional(),
});

export async function PUT(request: Request) {
  const auth = await requireModuleApi("settings");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid setting.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    await setSetting(parsed.data.key, parsed.data.value, parsed.data.description);

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "settings.update",
      entity: "system_settings",
      entityId: parsed.data.key,
      metadata: { value: parsed.data.value },
      severity: "warning",
    });

    return NextResponse.json({ ok: true, key: parsed.data.key });
  } catch (error) {
    return serverError(error);
  }
}
