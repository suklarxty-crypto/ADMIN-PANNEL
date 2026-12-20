import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ApiCatalogManager } from "@/components/admin/api-catalog-manager";

export const metadata: Metadata = { title: "API catalog" };

export default function AdminApisPage() {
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
