import { eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import { maintenanceSettings, systemSettings } from "./schema";

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.query.systemSettings.findFirst({
    where: eq(systemSettings.key, key),
  });
  if (!row) return fallback;
  return row.value as T;
}

export async function setSetting(
  key: string,
  value: unknown,
  description?: string,
) {
  await db
    .insert(systemSettings)
    .values({
      key,
      value: value as never,
      description: description ?? null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: value as never, updatedAt: new Date() },
    });
}

export type MaintenanceConfig = {
  enabled: boolean;
  title: string;
  description: string;
  startsAt: Date | null;
  endsAt: Date | null;
  allowlistPaths: string[];
  endpointMessages: Record<string, string>;
};

export async function getMaintenance(): Promise<MaintenanceConfig> {
  const row = await db.query.maintenanceSettings.findFirst({
    orderBy: (t, { desc }) => [desc(t.updatedAt)],
  });
  if (!row) {
    return {
      enabled: false,
      title: "Scheduled maintenance",
      description: "We are performing scheduled maintenance. Please check back shortly.",
      startsAt: null,
      endsAt: null,
      allowlistPaths: ["/login", "/register", "/admin/login", "/pricing"],
      endpointMessages: {},
    };
  }
  return {
    enabled: row.enabled,
    title: row.title,
    description: row.description,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    allowlistPaths: (row.allowlistPaths as string[]) ?? [],
    endpointMessages: (row.endpointMessages as Record<string, string>) ?? {},
  };
}

export async function isMaintenanceActive(): Promise<boolean> {
  const config = await getMaintenance();
  if (!config.enabled) return false;
  const now = new Date();
  if (config.startsAt && now < config.startsAt) return false;
  if (config.endsAt && now > config.endsAt) return false;
  return true;
}

export async function saveMaintenance(
  input: Omit<MaintenanceConfig, "startsAt" | "endsAt"> & {
    startsAt?: Date | null;
    endsAt?: Date | null;
  },
  updatedBy?: string | null,
) {
  const existing = await db.query.maintenanceSettings.findFirst({
    orderBy: (t, { desc }) => [desc(t.updatedAt)],
  });

  const values = {
    id: existing?.id ?? crypto.randomUUID(),
    enabled: input.enabled,
    title: input.title,
    description: input.description,
    startsAt: input.startsAt ?? null,
    endsAt: input.endsAt ?? null,
    allowlistPaths: input.allowlistPaths,
    endpointMessages: input.endpointMessages,
    updatedBy: updatedBy ?? null,
    updatedAt: new Date(),
  };

  await db
    .insert(maintenanceSettings)
    .values(values)
    .onConflictDoUpdate({
      target: maintenanceSettings.id,
      set: values,
    });
  return values;
}

export async function ensureDefaultSettings() {
  await db.execute(sql`
    insert into system_settings (key, value, description, updated_at)
    values ('platform.name', '"ANSH AFT API PANNEL"'::jsonb, 'Platform name', now())
    on conflict (key) do nothing
  `);
}
