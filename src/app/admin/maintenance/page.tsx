import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { MaintenancePanel } from "@/components/admin/maintenance-panel";

export const metadata: Metadata = { title: "Maintenance" };

export default function Page() {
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
