import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { ApiKeysPanel } from "@/components/admin/api-keys-panel";

export const metadata: Metadata = { title: "API keys" };

export default function Page() {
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
