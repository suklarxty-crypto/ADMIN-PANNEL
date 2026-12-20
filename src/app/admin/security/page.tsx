import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { SecurityPanel } from "@/components/admin/security-panel";

export const metadata: Metadata = { title: "Security center" };

export default function Page() {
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
