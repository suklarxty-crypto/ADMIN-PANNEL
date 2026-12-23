import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { NotificationsManager } from "@/components/admin/notifications-manager";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page() {
  await requireModule("notifications");
  return <NotificationsManager />;
}
