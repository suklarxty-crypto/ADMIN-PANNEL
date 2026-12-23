import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { SupportManager } from "@/components/admin/support-manager";

export const metadata: Metadata = { title: "Support tickets" };
export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  await requireModule("support");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support tickets"
        description="Customer support requests. Replies are visible to the customer on their ticket thread."
      />
      <SupportManager />
    </div>
  );
}
