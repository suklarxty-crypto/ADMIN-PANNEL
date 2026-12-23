import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { SecurityPanel } from "@/components/admin/security-panel";

export const metadata: Metadata = { title: "Security center" };

export default async function Page() {
  await requireModule("security");
  return (
    <div>
      <PageHeader
        title="Security center"
        description="Login activity, abuse signals and the protections active on this deployment."
      />
      <SecurityPanel />
    </div>
  );
}
