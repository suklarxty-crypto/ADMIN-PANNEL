import type { Metadata } from "next";
import { ErrorLogsManager } from "@/components/admin/error-logs-manager";

export const metadata: Metadata = { title: "Error logs" };

export default function Page() {
  return <ErrorLogsManager />;
}
