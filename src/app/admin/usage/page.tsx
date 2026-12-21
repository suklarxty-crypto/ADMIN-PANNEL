import type { Metadata } from "next";
import { UsageManager } from "@/components/admin/usage-manager";

export const metadata: Metadata = { title: "Usage analytics" };

export default function Page() {
  return <UsageManager />;
}
