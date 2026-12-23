import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { ProvidersManager } from "@/components/admin/providers-manager";

export const metadata: Metadata = { title: "Providers" };

export default async function Page() {
  await requireModule("providers");
  return <ProvidersManager />;
}
