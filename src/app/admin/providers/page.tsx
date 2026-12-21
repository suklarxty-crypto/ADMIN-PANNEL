import type { Metadata } from "next";
import { ProvidersManager } from "@/components/admin/providers-manager";

export const metadata: Metadata = { title: "Providers" };

export default function Page() {
  return <ProvidersManager />;
}
