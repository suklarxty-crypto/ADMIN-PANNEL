import { and, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import {
  adminModules,
  adminRoleModules,
  adminUserModules,
  user,
} from "./schema";

/**
 * Every admin surface is a module. The owner grants modules to roles and to
 * individual admins, so new modules can be added later without touching the
 * authentication code.
 */
export const MODULE_DEFINITIONS: {
  key: string;
  label: string;
  description: string;
  group: string;
  ownerOnly?: boolean;
}[] = [
  { key: "dashboard", label: "Dashboard", description: "Overview and analytics.", group: "Overview" },
  { key: "apis", label: "API Catalogue", description: "Add and edit APIs.", group: "Catalogue" },
  { key: "categories", label: "Categories", description: "Manage API categories.", group: "Catalogue" },
  { key: "pricing", label: "Pricing & Limits", description: "Prices, quotas and limits.", group: "Catalogue" },
  { key: "providers", label: "Providers", description: "Upstream providers and secrets.", group: "Catalogue" },
  { key: "documentation", label: "Documentation", description: "Published API docs.", group: "Catalogue" },
  { key: "customers", label: "Customers", description: "Customer accounts.", group: "Business" },
  { key: "subscriptions", label: "Subscriptions", description: "Customer subscriptions.", group: "Business" },
  { key: "orders", label: "Orders", description: "Orders and invoices.", group: "Business" },
  { key: "payments", label: "Payments", description: "Payment records.", group: "Business" },
  { key: "deposits", label: "Wallet Deposits", description: "Approve UPI deposits.", group: "Business" },
  { key: "wallet", label: "Wallet", description: "Wallet balances and adjustments.", group: "Business" },
  { key: "coupons", label: "Coupons", description: "Discount coupons.", group: "Business" },
  { key: "credits", label: "Credits", description: "Credit balances and grants.", group: "Business" },
  { key: "api-keys", label: "API Keys", description: "Customer API keys.", group: "Operations" },
  { key: "usage", label: "Usage & Logs", description: "Request logs and usage.", group: "Operations" },
  { key: "error-logs", label: "Error Logs", description: "Upstream failures.", group: "Operations" },
  { key: "audit-logs", label: "Audit Logs", description: "Administrative actions.", group: "Operations" },
  { key: "analytics", label: "Analytics", description: "Usage and revenue reports.", group: "Operations" },
  { key: "support", label: "Support", description: "Customer support tickets.", group: "Operations" },
  { key: "emails", label: "Emails", description: "Outbound email log.", group: "Operations" },
  { key: "notifications", label: "Notifications", description: "Customer notifications.", group: "Operations" },
  { key: "security", label: "Security", description: "Security settings and events.", group: "Platform" },
  { key: "admins", label: "Admin Accounts", description: "Create and grant admin access.", group: "Platform", ownerOnly: true },
  { key: "ip-allowlist", label: "IP Allowlist", description: "Restrict admin sign-in by IP.", group: "Platform", ownerOnly: true },
  { key: "settings", label: "Settings", description: "System settings.", group: "Platform" },
  { key: "storage", label: "Storage", description: "Uploaded files and storage.", group: "Platform" },
  { key: "maintenance", label: "Maintenance", description: "Maintenance mode.", group: "Platform" },
];

const ROLE_MODULES: Record<string, string[]> = {
  super_admin: MODULE_DEFINITIONS.map((m) => m.key),
  admin: MODULE_DEFINITIONS.filter((m) => !m.ownerOnly).map((m) => m.key),
  support: [
    "dashboard",
    "customers",
    "support",
    "usage",
    "error-logs",
    "emails",
    "notifications",
    "api-keys",
  ],
  viewer: ["dashboard", "usage", "analytics", "api-keys", "customers"],
  payment_admin: [
    "dashboard",
    "payments",
    "deposits",
    "wallet",
    "orders",
    "subscriptions",
    "coupons",
    "customers",
  ],
};

export type AdminRole = "super_admin" | "admin" | "support" | "viewer" | "payment_admin";

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  super_admin: "Owner / Super Admin",
  admin: "Admin",
  support: "Support Admin",
  payment_admin: "Payment Admin",
  viewer: "Viewer",
};

/** Creates the module catalogue and the default role grants. */
export async function syncAdminModules() {
  for (const [index, module] of MODULE_DEFINITIONS.entries()) {
    await db
      .insert(adminModules)
      .values({
        key: module.key,
        label: module.label,
        description: module.description,
        group: module.group,
        ownerOnly: module.ownerOnly ?? false,
        sortOrder: index,
      })
      .onConflictDoNothing();
  }

  const existing = await db.select().from(adminRoleModules);
  const known = new Set(existing.map((row) => `${row.role}:${row.moduleKey}`));

  for (const [role, modules] of Object.entries(ROLE_MODULES)) {
    for (const moduleKey of modules) {
      if (known.has(`${role}:${moduleKey}`)) continue;
      await db.insert(adminRoleModules).values({
        id: crypto.randomUUID(),
        role,
        moduleKey,
      });
    }
  }
}

/**
 * Guarantees the module catalogue exists before it is read or written.
 *
 * The catalogue is referenced by foreign keys from the role and per-admin
 * grant tables, so it has to be present before a grant can be inserted. The
 * sync runs at most once per server process.
 */
let syncPromise: Promise<void> | null = null;

export function ensureAdminModules(): Promise<void> {
  if (!syncPromise) {
    syncPromise = syncAdminModules().catch((error) => {
      // Allow a later request to retry instead of caching the failure.
      syncPromise = null;
      throw error;
    });
  }
  return syncPromise;
}

/** Modules granted to a role by default, plus per-admin overrides. */
export async function modulesForAdmin(
  userId: string,
  role: string,
): Promise<string[]> {
  await ensureAdminModules();
  const [roleGrants, userGrants] = await Promise.all([
    db
      .select({ moduleKey: adminRoleModules.moduleKey })
      .from(adminRoleModules)
      .where(eq(adminRoleModules.role, role)),
    db
      .select({ moduleKey: adminUserModules.moduleKey })
      .from(adminUserModules)
      .where(eq(adminUserModules.userId, userId)),
  ]);

  const set = new Set(roleGrants.map((row) => row.moduleKey));
  for (const grant of userGrants) set.add(grant.moduleKey);
  return [...set];
}

export function isOwnerRole(role: string | null) {
  return role === "super_admin";
}

/** Owner-only modules are never granted through the role table. */
export async function ownerOnlyModules() {
  await ensureAdminModules();
  const rows = await db
    .select()
    .from(adminModules)
    .where(eq(adminModules.ownerOnly, true));
  return rows.map((row) => row.key);
}

/** Grants a module to a single admin. */
export async function grantModuleToAdmin(userId: string, moduleKey: string) {
  await ensureAdminModules();
  await db
    .insert(adminUserModules)
    .values({ id: crypto.randomUUID(), userId, moduleKey })
    .onConflictDoNothing();
}

export async function revokeModuleFromAdmin(userId: string, moduleKey: string) {
  await ensureAdminModules();
  await db
    .delete(adminUserModules)
    .where(
      and(
        eq(adminUserModules.userId, userId),
        eq(adminUserModules.moduleKey, moduleKey),
      ),
    );
}

/** Grants or revokes a module for a whole role. */
export async function setRoleModule(
  role: string,
  moduleKey: string,
  granted: boolean,
) {
  await ensureAdminModules();
  if (granted) {
    await db
      .insert(adminRoleModules)
      .values({ id: crypto.randomUUID(), role, moduleKey })
      .onConflictDoNothing();
  } else {
    await db
      .delete(adminRoleModules)
      .where(
        and(
          eq(adminRoleModules.role, role),
          eq(adminRoleModules.moduleKey, moduleKey),
        ),
      );
  }
}

export async function listModuleDefinitions() {
  await ensureAdminModules();
  return db.select().from(adminModules).orderBy(adminModules.sortOrder);
}

/** Role grants per module, for the admin permission matrix. */
export async function roleModuleMap() {
  await ensureAdminModules();
  const rows = await db.select().from(adminRoleModules);
  const map: Record<string, string[]> = {};
  for (const row of rows) {
    map[row.role] = map[row.role] ?? [];
    map[row.role].push(row.moduleKey);
  }
  return map;
}

export async function adminUserIdsWithModule(moduleKey: string) {
  await ensureAdminModules();
  const rows = await db
    .select({ userId: adminUserModules.userId })
    .from(adminUserModules)
    .where(eq(adminUserModules.moduleKey, moduleKey));
  return rows.map((row) => row.userId);
}

export async function adminsWithModule(moduleKey: string) {
  await ensureAdminModules();
  const ids = await adminUserIdsWithModule(moduleKey);
  if (ids.length === 0) return [];
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
    })
    .from(user)
    .where(inArray(user.id, ids));
}
