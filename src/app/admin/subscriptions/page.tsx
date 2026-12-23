import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { SubscriptionsManager } from "@/components/admin/subscriptions-manager";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function Page() {
  await requireModule("subscriptions");
  return <SubscriptionsManager />;
}
