import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "./db";
import { adminRoles, user } from "./schema";

export type SessionInfo = {
  userId: string;
  email: string;
  name: string;
  role: string;
  isAdmin: boolean;
  adminRole: string | null;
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

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: userRow?.role ?? "customer",
    isAdmin: Boolean(roleRow),
    adminRole: roleRow?.role ?? null,
  };
}

export async function requireAdmin(): Promise<SessionInfo> {
  const session = await getSessionInfo();
  if (!session) redirect("/admin/login");
  if (!session.isAdmin) redirect("/login?error=admin_required");
  return session;
}

export async function requireCustomer(): Promise<SessionInfo> {
  const session = await getSessionInfo();
  if (!session) redirect("/login");
  return session;
}
