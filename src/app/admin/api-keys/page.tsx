import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { ApiKeysPanel } from "@/components/admin/api-keys-panel";

export const metadata: Metadata = { title: "API keys" };

export default async function Page() {
  await requireModule("api-keys");
  return (
    <div>
      <PageHeader
        title="API keys"
        description="Issue, rotate, disable and revoke the keys customers use against the gateway."
      />
      <ApiKeysPanel />
    </div>
  );
}
