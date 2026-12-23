import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { IpAllowlistManager } from "@/components/admin/ip-allowlist-manager";

export const metadata: Metadata = { title: "IP allowlist" };
export const dynamic = "force-dynamic";

export default async function AdminIpAllowlistPage() {
  await requireModule("ip-allowlist");

  return (
    <div className="space-y-6">
      <PageHeader
        title="IP allowlist"
        description="Restrict admin sign-in to known networks. Owner-only."
      />
      <IpAllowlistManager />
    </div>
  );
}
