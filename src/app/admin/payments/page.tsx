import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PaymentsManager } from "@/components/admin/payments-manager";

export const metadata: Metadata = { title: "Payments" };

export default async function Page() {
  await requireModule("payments");
  return <PaymentsManager />;
}
