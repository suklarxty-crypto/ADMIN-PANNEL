import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { DocumentationManager } from "@/components/admin/documentation-manager";

export const metadata: Metadata = { title: "Documentation" };

export default async function AdminDocumentationPage() {
  await requireModule("documentation");
  return (
    <div className="space-y-4">
      <PageHeader
        title="Documentation"
        description="Write the request and response examples customers see for each endpoint."
      />
      <DocumentationManager />
    </div>
  );
}
