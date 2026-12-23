import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { ApiCreateForm } from "@/components/admin/api-create-form";

export const metadata: Metadata = { title: "New API" };

export default async function AdminNewApiPage() {
  await requireModule("apis");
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
