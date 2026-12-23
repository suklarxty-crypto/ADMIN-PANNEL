import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { OrdersManager } from "@/components/admin/orders-manager";

export const metadata: Metadata = { title: "Orders" };

export default async function Page() {
  await requireModule("orders");
  return <OrdersManager />;
}
