import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiCatalog, customerApiKeys } from "@/lib/schema";
import { requireCustomer } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { CopyButton } from "@/components/shared";
import { ApiTester } from "@/components/customer/api-tester";
import { publicBaseUrl } from "@/lib/brand";

export const metadata: Metadata = { title: "Documentation" };
export const dynamic = "force-dynamic";

export default async function CustomerDocumentationPage() {
  const session = await requireCustomer();

  const rows = await db
    .select()
    .from(apiCatalog)
    .where(eq(apiCatalog.visibility, "public"))
    .orderBy(asc(apiCatalog.category), asc(apiCatalog.name));

  const keys = await db
    .select({
      id: customerApiKeys.id,
      name: customerApiKeys.name,
      prefix: customerApiKeys.prefix,
    })
    .from(customerApiKeys)
    .where(eq(customerApiKeys.userId, session.userId));

  const authExample = `curl -H "Authorization: Bearer ansh_live_..." \\\n     "${publicBaseUrl()}/api/v1/weather?lat=28.61&lon=77.21"`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Documentation"
        description="How to authenticate and call every endpoint exposed by the gateway."
      />

      <Card>
        <CardHeader>
          <CardTitle>Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-[var(--color-muted)]">
          <p>
            Send your key as a bearer token. The raw key is only shown once, when
            you create it in{" "}
            <Link href="/dashboard/api-keys" className="text-[var(--color-primary)] hover:underline">
              API keys
            </Link>
            .
          </p>
          <pre className="overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed">
            {authExample}
          </pre>
          <p>
            Successful responses return a <code className="font-mono">data</code>{" "}
            payload plus a <code className="font-mono">meta</code> object with
            the request id, credits consumed and the remaining balance. Errors
            return an <code className="font-mono">error</code> object with a
            stable code you can branch on.
          </p>
        </CardContent>
      </Card>

      <ApiTester
        keys={keys}
        apis={rows.map((item) => ({
          id: item.id,
          name: item.name,
          slug: item.slug,
          httpMethod: item.httpMethod,
          description: item.description,
          requiredParams: Array.isArray(item.requiredParams)
            ? (item.requiredParams as { name: string; type?: string; description?: string }[])
            : [],
          optionalParams: Array.isArray(item.optionalParams)
            ? (item.optionalParams as { name: string; type?: string; description?: string }[])
            : [],
        }))}
      />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--color-muted)]">
            No endpoints have been published yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div className="min-w-0">
                  <CardTitle>{item.name}</CardTitle>
                  <p className="mt-1 font-mono text-[11px] text-[var(--color-subtle)]">
                    {item.httpMethod} /api/v1/{item.slug}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </CardHeader>
              <CardContent className="space-y-4 text-xs text-[var(--color-muted)]">
                <p className="leading-relaxed">{item.description}</p>

                {Array.isArray(item.requiredParams) &&
                item.requiredParams.length > 0 ? (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      Required parameters
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {(item.requiredParams as { name: string; description?: string }[]).map(
                        (param) => (
                          <li key={param.name} className="font-mono text-[11px]">
                            {param.name}
                            {param.description ? (
                              <span className="ml-2 font-sans text-[var(--color-subtle)]">
                                {param.description}
                              </span>
                            ) : null}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                ) : null}

                {item.requestExample ? (
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                        Request
                      </p>
                      <CopyButton value={item.requestExample} label="Copy" />
                    </div>
                    <pre className="mt-1.5 overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed">
                      {item.requestExample}
                    </pre>
                  </div>
                ) : null}

                {item.responseExample ? (
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                        Response
                      </p>
                      <CopyButton value={item.responseExample} label="Copy" />
                    </div>
                    <pre className="mt-1.5 overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed">
                      {item.responseExample}
                    </pre>
                  </div>
                ) : null}

                {item.documentation ? (
                  <p className="leading-relaxed whitespace-pre-wrap">
                    {item.documentation}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-3 text-[11px] text-[var(--color-subtle)]">
                  <span>{item.creditCost} credit(s) per call</span>
                  <span>·</span>
                  <span>{item.rateLimitPerMinute} requests/min</span>
                  <span>·</span>
                  <span>{item.monthlyQuota.toLocaleString()} monthly quota</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
