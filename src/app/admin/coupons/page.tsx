import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { CouponsManager } from "@/components/admin/coupons-manager";

export const metadata: Metadata = { title: "Coupons" };

export default async function Page() {
  await requireModule("coupons");
  return <CouponsManager />;
}
