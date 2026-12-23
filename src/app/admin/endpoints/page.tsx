import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { EndpointsManager } from "@/components/admin/endpoints-manager";

export const metadata: Metadata = { title: "API endpoints" };

export default async function Page() {
  await requireModule("apis");
  return <EndpointsManager />;
}
