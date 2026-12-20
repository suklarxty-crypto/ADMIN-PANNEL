import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "API catalog" };
export const dynamic = "force-dynamic";

export default async function ApiCatalogPage() {
  const rows = await db
    .select()
    .from(apiCatalog)
    .where(eq(apiCatalog.visibility, "public"))
    .orderBy(asc(apiCatalog.category), asc(apiCatalog.name));

  const byCategory = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byCategory.get(row.category) ?? [];
    list.push(row);
    byCategory.set(row.category, list);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          API catalog
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
          {rows.length} APIs are available through the Zenith gateway. Every call
          is authenticated, metered and logged.
        </p>
      </div>

      {rows.length === 0 ? (
        <Card className="mt-10">
          <CardContent className="p-8 text-center text-sm text-[var(--color-muted)]">
            The catalog is being prepared. Sign in to see the full list.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-10 space-y-10">
          {[...byCategory.entries()].map(([category, items]) => (
            <section key={category}>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                {category}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold">{item.name}</h3>
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                            GET /api/v1/{item.slug}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[var(--color-muted)]">
                        {item.description}
                      </p>
                      <div className="mt-4 flex items-center gap-3 text-[11px] text-[var(--color-subtle)]">
                        <span>{item.creditCost} credit(s)</span>
                        <span>·</span>
                        <span>{item.rateLimitPerMinute}/min</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
