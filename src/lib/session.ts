import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "./db";
import { adminRoles, user } from "./schema";
import { isOwnerRole, modulesForAdmin } from "./admin-modules";

export type SessionInfo = {
  userId: string;
  email: string;
  name: string;
  role: string;
  isAdmin: boolean;
  adminRole: string | null;
  modules: string[];
  isOwner: boolean;
};

export async function getSessionInfo(): Promise<SessionInfo | null> {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session?.user) return null;

  const [roleRow] = await db
    .select()
    .from(adminRoles)
    .where(eq(adminRoles.userId, session.user.id))
    .limit(1);

  const userRow = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
    columns: { role: true, banned: true },
  });

  const adminRole = roleRow?.role ?? null;
  const isAdmin = Boolean(roleRow);
  const modules = isAdmin
    ? await modulesForAdmin(session.user.id, adminRole ?? "viewer")
    : [];

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: userRow?.role ?? "customer",
    isAdmin,
    adminRole,
    modules,
    isOwner: isOwnerRole(adminRole),
  };
}

export async function requireAdmin(): Promise<SessionInfo> {
  const session = await getSessionInfo();
  if (!session) redirect("/admin/login");
  if (!session.isAdmin) redirect("/login?error=admin_required");
  return session;
}

/**
 * Guards an admin module. Admins only reach the modules the owner granted
 * them; the owner reaches everything.
 */
export async function requireModule(
  moduleKey: string,
): Promise<SessionInfo> {
  const session = await requireAdmin();
  if (!session.isOwner && !session.modules.includes(moduleKey)) {
    redirect("/admin/dashboard?error=module_not_permitted");
  }
  return session;
}

export async function requireCustomer(): Promise<SessionInfo> {
  const session = await getSessionInfo();
  if (!session) redirect("/login");
  return session;
}
