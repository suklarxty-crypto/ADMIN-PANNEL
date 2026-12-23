import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { AdminsManager } from "@/components/admin/admins-manager";

export const metadata: Metadata = { title: "Admin accounts" };
export const dynamic = "force-dynamic";

export default async function AdminAccountsPage() {
  await requireModule("admins");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin accounts"
        description="Create administrators and control exactly which modules they can reach. Owner-only."
      />
      <AdminsManager />
    </div>
  );
}
