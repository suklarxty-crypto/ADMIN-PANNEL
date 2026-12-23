import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { LogsManager } from "@/components/admin/logs-manager";

export const metadata: Metadata = { title: "Request logs" };

export default async function Page() {
  await requireModule("usage");
  return <LogsManager />;
}
