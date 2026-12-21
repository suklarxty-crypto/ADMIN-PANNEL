import type { Metadata } from "next";
import { AuditLogsManager } from "@/components/admin/audit-logs-manager";

export const metadata: Metadata = { title: "Audit logs" };

export default function Page() {
  return <AuditLogsManager />;
}
