import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { CustomersManager } from "@/components/admin/customers-manager";

export const metadata: Metadata = { title: "Customers" };

export default async function Page() {
  await requireModule("customers");
  return <CustomersManager />;
}
