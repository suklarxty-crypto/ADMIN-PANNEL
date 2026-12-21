import { redirect } from "next/navigation";
import { getSessionInfo } from "@/lib/session";
import { Sidebar, ADMIN_NAV } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { db } from "@/lib/db";
import { and, eq, sql } from "drizzle-orm";
import { notifications } from "@/lib/schema";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionInfo();
  if (!session) redirect("/admin/login");
  if (!session.isAdmin) redirect("/login?error=admin_required");

  const [unread] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.read, false)));

  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      <Sidebar groups={ADMIN_NAV} brand="ANSH AFT Admin" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={session.name}
          userEmail={session.email}
          isAdmin
          unreadCount={unread?.value ?? 0}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
