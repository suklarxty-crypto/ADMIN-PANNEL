import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ProviderSecretsPanel } from "@/components/admin/provider-secrets-panel";

export const metadata: Metadata = { title: "Provider secrets" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Provider secrets"
        description="Encrypted upstream credentials, stored write-only with AES-256-GCM."
      />
      <ProviderSecretsPanel />
    </div>
  );
}
