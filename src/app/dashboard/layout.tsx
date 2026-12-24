import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionInfo } from "@/lib/session";
import { Sidebar } from "@/components/layout/sidebar";
import { CUSTOMER_NAV } from "@/components/layout/nav-config";
import { Topbar } from "@/components/layout/topbar";
import { db } from "@/lib/db";
import { and, eq, sql } from "drizzle-orm";
import { notifications } from "@/lib/schema";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionInfo();
  if (!session) redirect("/login");

  const [unread] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(eq(notifications.read, false), eq(notifications.userId, session.userId)),
    );

  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      <Sidebar groups={CUSTOMER_NAV} brand="ANSH AFT" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={session.name}
          userEmail={session.email}
          unreadCount={unread?.value ?? 0}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
