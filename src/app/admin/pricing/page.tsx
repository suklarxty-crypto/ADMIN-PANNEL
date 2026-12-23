import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { PricingManager } from "@/components/admin/pricing-manager";

export const metadata: Metadata = { title: "Pricing and limits" };
export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  await requireModule("pricing");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing & limits"
        description="Set the wallet price, request quota and rate limits for every API, and override limits for individual customers."
      />
      <PricingManager />
    </div>
  );
}
