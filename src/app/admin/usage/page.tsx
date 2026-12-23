import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { UsageManager } from "@/components/admin/usage-manager";

export const metadata: Metadata = { title: "Usage analytics" };

export default async function Page() {
  await requireModule("usage");
  return <UsageManager />;
}
