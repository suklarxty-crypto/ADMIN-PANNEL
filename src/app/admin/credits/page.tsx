import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { CreditsPanel } from "@/components/admin/credits-panel";

export const metadata: Metadata = { title: "Credits" };

export default async function Page() {
  await requireModule("credits");
  return (
    <div>
      <PageHeader
        title="Credits"
        description="Grant and deduct credits with a full audit trail. Balances can never go negative."
      />
      <CreditsPanel />
    </div>
  );
}
