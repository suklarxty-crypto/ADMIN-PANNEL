import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PlansManager } from "@/components/admin/plans-manager";

export const metadata: Metadata = { title: "Plans" };

export default async function Page() {
  await requireModule("pricing");
  return <PlansManager />;
}
