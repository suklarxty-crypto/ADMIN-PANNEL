import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ApiCreateForm } from "@/components/admin/api-create-form";

export const metadata: Metadata = { title: "New API" };

export default function AdminNewApiPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Add an API"
        description="Register a new upstream endpoint and expose it through the gateway."
      />
      <ApiCreateForm />
    </div>
  );
}
