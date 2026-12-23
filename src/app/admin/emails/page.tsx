import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { EmailsManager } from "@/components/admin/emails-manager";

export const metadata: Metadata = { title: "Email center" };

export default async function Page() {
  await requireModule("emails");
  return <EmailsManager />;
}
