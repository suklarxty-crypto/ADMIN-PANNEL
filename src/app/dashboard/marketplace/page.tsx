import type { Metadata } from "next";
import Link from "next/link";
import { CatalogExplorer } from "@/components/public/catalog-explorer";
import { PricingCards } from "@/components/public/pricing-cards";
import { PageHeader } from "@/components/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { listCatalogCategories, listPublicApis } from "@/lib/catalog";
import { listPlanCards } from "@/lib/pricing";

export const metadata: Metadata = { title: "Marketplace" };
export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const [apis, categories, plans] = await Promise.all([
    listPublicApis(),
    listCatalogCategories(),
    listPlanCards(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="API marketplace"
        description="Search every available API, compare the plans that include it and purchase access."
        actions={
          <Link
            href="/pricing"
            className="rounded-lg border border-[var(--color-border-strong)] px-3 py-1.5 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
          >
            Compare plans
          </Link>
        }
      />

      <Tabs defaultValue="apis">
        <TabsList>
          <TabsTrigger value="apis">Individual APIs</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="apis">
          <CatalogExplorer apis={apis} categories={categories} signedIn />
        </TabsContent>

        <TabsContent value="plans">
          <PricingCards plans={plans} signedIn />
        </TabsContent>
      </Tabs>
    </div>
  );
}
