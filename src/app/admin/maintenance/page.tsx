import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { MaintenancePanel } from "@/components/admin/maintenance-panel";

export const metadata: Metadata = { title: "Maintenance" };

export default async function Page() {
  await requireModule("maintenance");
  return (
    <div>
      <PageHeader
        title="Maintenance"
        description="Global maintenance controls and per-endpoint messages."
      />
      <MaintenancePanel />
    </div>
  );
}
