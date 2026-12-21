import type { Metadata } from "next";
import { EmailsManager } from "@/components/admin/emails-manager";

export const metadata: Metadata = { title: "Email center" };

export default function Page() {
  return <EmailsManager />;
}
