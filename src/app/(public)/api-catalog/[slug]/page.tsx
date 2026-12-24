import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Gauge,
  KeyRound,
  Layers,
  Lock,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/public/code-block";
import { getPublicApi } from "@/lib/catalog";
import { latestObservedResponse } from "@/lib/observed-responses";
import { pageMetadata } from "@/lib/seo";
import { getSessionInfo } from "@/lib/session";
import { formatCurrency, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: Params): Promise<Metadata> {
  const { slug } = await params;
  const api = await getPublicApi(slug);
  if (!api) {
    return {
      title: "API not found",
      robots: { index: false, follow: false },
    };
  }
  return pageMetadata({
    title: api.name,
    description: api.description,
    path: `/api-catalog/${api.slug}`,
  });
}

export default async function ApiDetailPage({ params }: Params) {
  const { slug } = await params;
  const api = await getPublicApi(slug);
  if (!api) notFound();

  const session = await getSessionInfo();
  const observed = await latestObservedResponse(api.id);
  const observedText = observed
    ? JSON.stringify(observed.sample, null, 2)
    : null;
  const signedIn = Boolean(session);
  const accessHref = signedIn
    ? `/dashboard/apis?purchase=${api.slug}`
    : `/login?next=${encodeURIComponent(`/dashboard/apis?purchase=${api.slug}`)}`;

  const requiredParams = Array.isArray(api.requiredParams)
    ? (api.requiredParams as { name: string; type: string; description?: string }[])
    : [];
  const optionalParams = Array.isArray(api.optionalParams)
    ? (api.optionalParams as { name: string; type: string; description?: string }[])
    : [];

  const queryExample = requiredParams
    .map((param) => `${param.name}=<${param.type}>`)
    .join("&");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/api-catalog"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted)] transition-colors hover:text-[var(--color-foreground)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to catalog
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <span className="inline-flex rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[var(--color-muted)]">
            {api.category}
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            {api.name}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            {api.description}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <SpecTile
              icon={Gauge}
              label="Rate limit"
              value={`${api.rateLimitPerMinute} requests / minute`}
            />
            <SpecTile
              icon={Layers}
              label="Monthly quota"
              value={`${formatNumber(api.monthlyQuota)} requests`}
            />
            <SpecTile
              icon={Zap}
              label="Credit cost"
              value={`${api.creditCost} credit${api.creditCost === 1 ? "" : "s"} per call`}
            />
            <SpecTile
              icon={Lock}
              label="Authentication"
              value="Bearer API key"
            />
          </div>

          {api.features.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Features
              </h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {api.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-xs text-[var(--color-muted)]"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--color-primary)]" />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {api.useCases.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Use cases
              </h2>
              <ul className="mt-4 space-y-2">
                {api.useCases.map((useCase) => (
                  <li
                    key={useCase}
                    className="flex items-start gap-2 text-xs text-[var(--color-muted)]"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#7c3aed]" />
                    {useCase}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-10">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
              Endpoint
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)]">
              <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-4 py-3">
                <span className="rounded-md bg-[rgba(34,197,94,0.14)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-success)]">
                  {api.httpMethod}
                </span>
                <code className="font-mono text-[11px] text-[var(--color-foreground)]">
                  /api/v1/{api.slug}
                </code>
              </div>
              <div className="bg-[#08090d] px-4 py-4 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
                <p>GET {`$BASE_URL`}/api/v1/{api.slug}{queryExample ? `?${queryExample}` : ""}</p>
              </div>
            </div>
          </section>

          {requiredParams.length > 0 || optionalParams.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Parameters
              </h2>
              <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--color-border)]">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-[var(--color-surface-2)] text-[var(--color-subtle)]">
                      <th className="px-4 py-2.5 font-medium">Name</th>
                      <th className="px-4 py-2.5 font-medium">Type</th>
                      <th className="px-4 py-2.5 font-medium">Required</th>
                      <th className="px-4 py-2.5 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...requiredParams, ...optionalParams].map((param) => (
                      <tr
                        key={param.name}
                        className="border-t border-[var(--color-border)]"
                      >
                        <td className="px-4 py-2.5 font-mono text-[11px]">
                          {param.name}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--color-muted)]">
                          {param.type}
                        </td>
                        <td className="px-4 py-2.5">
                          {requiredParams.some((p) => p.name === param.name) ? (
                            <span className="text-[var(--color-danger)]">required</span>
                          ) : (
                            <span className="text-[var(--color-subtle)]">optional</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--color-muted)]">
                          {param.description ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="mt-10 grid gap-4 lg:grid-cols-2">
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Example request
              </h2>
              <CodeBlock
                language="bash"
                code={
                  api.requestExample ??
                  `curl -H "Authorization: Bearer $ANSH_API_KEY" "$BASE_URL/api/v1/${api.slug}"`
                }
              />
            </div>
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Observed response
              </h2>
              {observed && observedText ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[var(--color-subtle)]">
                    <span
                      className={
                        observed.statusCode >= 200 && observed.statusCode < 300
                          ? "rounded bg-[rgba(34,197,94,0.12)] px-1.5 py-0.5 font-semibold text-[var(--color-success)]"
                          : "rounded bg-[rgba(239,68,68,0.12)] px-1.5 py-0.5 font-semibold text-[var(--color-danger)]"
                      }
                    >
                      HTTP {observed.statusCode}
                    </span>
                    <span>{observed.contentType ?? "unknown type"}</span>
                    <span>{observed.durationMs} ms</span>
                    <span>{observed.fieldCount} fields</span>
                  </div>
                  <CodeBlock language="json" code={observedText.slice(0, 4000)} />
                  <p className="text-[10px] leading-relaxed text-[var(--color-subtle)]">
                    Captured from a real gateway response. Sensitive values are
                    redacted before publication.
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-4 text-xs leading-relaxed text-[var(--color-muted)]">
                  No live response has been recorded for this API yet. Documentation
                  appears here only after a real request has been observed.
                </p>
              )}
            </div>
          </section>

          {api.documentation ? (
            <section className="mt-10">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Notes
              </h2>
              <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[var(--color-muted)]">
                {api.documentation}
              </p>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-muted)]">
              <KeyRound className="h-4 w-4" />
              Available plans
            </div>

            {api.plans.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--color-muted)]">
                This API is not currently bundled into a plan. Contact us to
                enable access for your account.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {api.plans.map((plan) => (
                  <li
                    key={plan.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{plan.name}</p>
                      {plan.isPopular ? (
                        <span className="rounded-full bg-[rgba(59,130,246,0.16)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#7dd3fc]">
                          Popular
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted)]">
                      {formatNumber(plan.requestQuota)} requests/month ·{" "}
                      {plan.durationDays} days validity
                    </p>
                    <p className="mt-2 text-lg font-semibold tracking-tight">
                      {formatCurrency(plan.amount / 100, api.currency)}
                      <span className="ml-1 text-[11px] font-normal text-[var(--color-subtle)]">
                        /month
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 space-y-2">
              <Button className="w-full" asChild>
                <Link href={accessHref}>
                  Get API Access <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button className="w-full" variant="outline" asChild>
                <Link href="/pricing">View Pricing</Link>
              </Button>
              <Button className="w-full" variant="ghost" asChild>
                <Link href="/documentation">Read Documentation</Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SpecTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-2 text-sm font-medium">{value}</p>
    </div>
  );
}
