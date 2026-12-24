import { CatalogExplorer } from "@/components/public/catalog-explorer";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { listCatalogCategories, listPublicApis } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { getSessionInfo } from "@/lib/session";

export const metadata = pageMetadata({
  title: "API Catalog",
  description:
    "Browse every API available on ANSH AFT API PANNEL — endpoints, limits, plans and pricing from the official API platform by Ansh Aft.",
  path: "/api-catalog",
});
export const dynamic = "force-dynamic";

export default async function ApiCatalogPage() {
  const session = await getSessionInfo();
  const [apis, categories] = await Promise.all([
    listPublicApis(),
    listCatalogCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          align="left"
          eyebrow="Marketplace"
          title="Every API, one integration"
          description="Search the catalog, filter by category or price and compare the plans that include each API. No login required to browse."
        />
      </Reveal>

      <div className="mt-10">
        <CatalogExplorer
          apis={apis}
          categories={categories}
          signedIn={Boolean(session)}
        />
      </div>
    </div>
  );
}
