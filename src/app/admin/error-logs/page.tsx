import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { ErrorLogsManager } from "@/components/admin/error-logs-manager";

export const metadata: Metadata = { title: "Error logs" };

export default async function Page() {
  await requireModule("error-logs");
  return <ErrorLogsManager />;
}
