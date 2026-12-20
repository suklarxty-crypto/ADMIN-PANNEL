import type { Metadata } from "next";
import { PageHeader } from "@/components/shared";
import { StoragePanel } from "@/components/admin/storage-panel";

export const metadata: Metadata = { title: "Firebase storage" };

export default function Page() {
  return (
    <div>
      <PageHeader
        title="Firebase storage"
        description="Browse, upload and remove objects in the project storage bucket."
      />
      <StoragePanel />
    </div>
  );
}
