import type { Metadata } from "next";
import { LogsManager } from "@/components/admin/logs-manager";

export const metadata: Metadata = { title: "Request logs" };

export default function Page() {
  return <LogsManager />;
}
