import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { AuditLogsManager } from "@/components/admin/audit-logs-manager";

export const metadata: Metadata = { title: "Audit logs" };

export default async function Page() {
  await requireModule("audit-logs");
  return <AuditLogsManager />;
}
