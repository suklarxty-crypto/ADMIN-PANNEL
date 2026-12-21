import type { Metadata } from "next";
import { PlansManager } from "@/components/admin/plans-manager";

export const metadata: Metadata = { title: "Plans" };

export default function Page() {
  return <PlansManager />;
}
