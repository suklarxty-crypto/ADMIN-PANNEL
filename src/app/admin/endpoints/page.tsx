import type { Metadata } from "next";
import { EndpointsManager } from "@/components/admin/endpoints-manager";

export const metadata: Metadata = { title: "API endpoints" };

export default function Page() {
  return <EndpointsManager />;
}
