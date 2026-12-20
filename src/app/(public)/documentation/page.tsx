import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Documentation" };
export const dynamic = "force-dynamic";

export default async function DocumentationPage() {
  const rows = await db
    .select()
    .from(apiCatalog)
    .where(eq(apiCatalog.visibility, "public"))
    .orderBy(asc(apiCatalog.category), asc(apiCatalog.name));

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Documentation</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
        Authenticate with the <code className="font-mono text-xs">Authorization: Bearer &lt;your-api-key&gt;</code> header.
        Every response includes a <code className="font-mono text-xs">meta.request_id</code> you can quote in support requests.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Request format</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
{`curl -H "Authorization: Bearer zcloud_live_..." \
     "https://api.zenith.cloud/api/v1/weather?lat=28.61&lon=77.21"`}
          </pre>
        </CardContent>
      </Card>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
        Endpoints
      </h2>

      {rows.length === 0 ? (
        <Card className="mt-4">
          <CardContent className="p-6 text-sm text-[var(--color-muted)]">
            No public endpoints have been published yet.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-4 space-y-4">
          {rows.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div>
                  <CardTitle>{item.name}</CardTitle>
                  <p className="mt-1 font-mono text-[11px] text-[var(--color-subtle)]">
                    {item.httpMethod} /api/v1/{item.slug}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                  {item.description}
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      Credit cost
                    </p>
                    <p className="text-xs">{item.creditCost}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      Rate limit
                    </p>
                    <p className="text-xs">{item.rateLimitPerMinute}/min</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      Monthly quota
                    </p>
                    <p className="text-xs">{item.monthlyQuota}</p>
                  </div>
                </div>
                {item.documentation ? (
                  <pre className="overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
                    {item.documentation}
                  </pre>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
