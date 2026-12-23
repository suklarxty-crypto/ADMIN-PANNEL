import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { ApiCatalogManager } from "@/components/admin/api-catalog-manager";

export const metadata: Metadata = { title: "API catalog" };

export default async function AdminApisPage() {
  await requireModule("apis");
  return (
    <div>
      <PageHeader
        title="API Catalog"
        description="Configure every gateway endpoint: routing, credits, quotas, status and documentation."
      />
      <ApiCatalogManager />
    </div>
  );
}
