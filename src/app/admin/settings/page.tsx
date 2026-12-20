import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { SettingsPanel } from "@/components/admin/settings-panel";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Platform-wide configuration stored in the database."
      />
      <SettingsPanel />
    </div>
  );
}
