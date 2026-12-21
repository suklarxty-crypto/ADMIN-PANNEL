import type { Metadata } from "next";
import { SubscriptionsManager } from "@/components/admin/subscriptions-manager";

export const metadata: Metadata = { title: "Subscriptions" };

export default function Page() {
  return <SubscriptionsManager />;
}
