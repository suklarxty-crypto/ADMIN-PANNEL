import type { Metadata } from "next";
import { requireModule } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { CategoriesManager } from "@/components/admin/categories-manager";

export const metadata: Metadata = { title: "API categories" };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireModule("categories");

  return (
    <div className="space-y-6">
      <PageHeader
        title="API categories"
        description="Categories drive the public catalogue filters. New categories appear as soon as they contain a public API."
      />
      <CategoriesManager />
    </div>
  );
}
