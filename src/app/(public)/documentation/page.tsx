import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { CodeBlock } from "@/components/public/code-block";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { listPublicApis } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { formatNumber } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "API Documentation",
  description:
    "Get started with ANSH AFT API PANNEL — authentication, endpoints, parameters, error codes and rate limits for the official API platform.",
  path: "/documentation",
});
export const dynamic = "force-dynamic";

const ERROR_CODES = [
  { code: "missing_api_key", status: "401", meaning: "No Authorization header was sent." },
  { code: "invalid_api_key", status: "401", meaning: "The key does not match any active key." },
  { code: "key_revoked", status: "403", meaning: "The key was revoked or disabled." },
  { code: "key_expired", status: "403", meaning: "The key passed its expiry date." },
  { code: "api_not_allowed", status: "403", meaning: "Your plan or key does not include this API." },
  { code: "api_disabled", status: "403", meaning: "The API is not currently available." },
  { code: "api_maintenance", status: "503", meaning: "The API is under maintenance." },
  { code: "rate_limit_exceeded", status: "429", meaning: "Per-minute limit reached for this key." },
  { code: "quota_exceeded", status: "429", meaning: "Monthly quota reached for this key." },
  { code: "insufficient_credits", status: "402", meaning: "Your credit balance is too low." },
  { code: "provider_not_configured", status: "503", meaning: "The upstream provider is not configured." },
  { code: "provider_error", status: "502", meaning: "The upstream provider failed to answer." },
  { code: "upstream_timeout", status: "504", meaning: "The upstream provider timed out." },
  { code: "invalid_request", status: "400", meaning: "The request was malformed." },
];

export default async function DocumentationPage() {
  const apis = await listPublicApis();
  const sample = apis[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          align="left"
          eyebrow="Documentation"
          title="Developer documentation"
          description="Everything below applies to every API on the platform: one base URL, one authentication scheme, one response envelope."
        />
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav className="hidden lg:block">
          <div className="sticky top-24 space-y-2 text-xs">
            {[
              ["Getting started", "#getting-started"],
              ["Base URL", "#base-url"],
              ["Authentication", "#authentication"],
              ["Endpoints", "#endpoints"],
              ["Parameters", "#parameters"],
              ["Response format", "#response-format"],
              ["Error codes", "#error-codes"],
              ["Rate limits", "#rate-limits"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="block rounded-lg px-3 py-1.5 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-14">
          <section id="getting-started">
            <h2 className="text-xl font-semibold tracking-tight">Getting started</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Create an account, choose a plan that includes the API you need,
              then generate an API key from your dashboard. The key is displayed
              exactly once — copy it at that moment and store it in your secret
              manager.
            </p>
            <ol className="mt-5 space-y-3">
              {[
                "Register and sign in to your dashboard.",
                "Browse the API catalog and pick a plan (or a single API).",
                "Complete checkout — access activates once the payment is confirmed.",
                "Create an API key in My API Keys and copy the secret.",
                "Send your first request to the gateway.",
              ].map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-3 text-xs leading-relaxed text-[var(--color-muted)]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] text-[10px] font-semibold text-[var(--color-primary)]">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>

          <section id="base-url">
            <h2 className="text-xl font-semibold tracking-tight">Base URL</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              All gateway endpoints live under a single prefix. Append the API
              slug to reach a specific upstream.
            </p>
            <div className="mt-4">
              <CodeBlock language="bash" code={`$BASE_URL/api/v1/{api-slug}`} />
            </div>
          </section>

          <section id="authentication">
            <h2 className="text-xl font-semibold tracking-tight">Authentication</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Send your key as a bearer token in the{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                Authorization
              </code>{" "}
              header. Keys are stored as hashes, so treat them like passwords.
            </p>
            <div className="mt-4">
              <CodeBlock
                language="bash"
                code={`curl "$BASE_URL/api/v1/${
                  sample?.slug ?? "weather"
                }" \\
  -H "Authorization: Bearer $ANSH_API_KEY" \\
  -H "Accept: application/json"`}
              />
            </div>
          </section>

          <section id="endpoints">
            <h2 className="text-xl font-semibold tracking-tight">Endpoints</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Every catalog entry maps to one upstream endpoint. HTTP methods are
              listed per API and are enforced by the gateway.
            </p>
            <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--color-border)]">
              <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[var(--color-surface-2)] text-[var(--color-subtle)]">
                    <th className="px-4 py-2.5 font-medium">Method</th>
                    <th className="px-4 py-2.5 font-medium">Endpoint</th>
                    <th className="px-4 py-2.5 font-medium">API</th>
                    <th className="px-4 py-2.5 font-medium">Rate limit</th>
                    <th className="px-4 py-2.5 font-medium">Quota</th>
                  </tr>
                </thead>
                <tbody>
                  {apis.map((api) => (
                    <tr key={api.id} className="border-t border-[var(--color-border)]">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--color-success)]">
                        {api.httpMethod}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        /api/v1/{api.slug}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/api-catalog/${api.slug}`}
                          className="text-[var(--color-primary)] hover:underline"
                        >
                          {api.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-muted)]">
                        {api.rateLimitPerMinute}/min
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-muted)]">
                        {formatNumber(api.monthlyQuota)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="parameters">
            <h2 className="text-xl font-semibold tracking-tight">Parameters</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Query parameters are forwarded to the upstream provider unchanged.
              Required parameters are validated per API — open an API page for
              its exact parameter list.
            </p>
            <div className="mt-4">
              <CodeBlock
                language="bash"
                code={`curl "$BASE_URL/api/v1/${
                  sample?.slug ?? "weather"
                }?${sample && Array.isArray(sample.requiredParams) && sample.requiredParams.length
                  ? (sample.requiredParams as { name: string }[])
                      .map((param) => `${param.name}=<value>`)
                      .join("&")
                  : "key=value"}" \\
  -H "Authorization: Bearer $ANSH_API_KEY"`}
              />
            </div>
          </section>

          <section id="response-format">
            <h2 className="text-xl font-semibold tracking-tight">Response format</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Successful responses always wrap the upstream payload in{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                data
              </code>{" "}
              and add a{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                meta
              </code>{" "}
              object with the request id and the credits charged.
            </p>
            <div className="mt-4">
              <CodeBlock
                language="json"
                code={`{
  "data": {
    "result": "..."
  },
  "meta": {
    "request_id": "8f21c0e6-2f7b-4a1e-9b5f-1c2d3e4f5a6b",
    "api": "${sample?.slug ?? "weather"}",
    "credits_used": 1,
    "credits_remaining": 249,
    "duration_ms": 142
  }
}`}
              />
            </div>
          </section>

          <section id="error-codes">
            <h2 className="text-xl font-semibold tracking-tight">Error codes</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Errors return a JSON body with an{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                error
              </code>{" "}
              message and a machine-readable{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                code
              </code>
              . Always log the{" "}
              <code className="font-mono text-xs text-[var(--color-foreground)]">
                request_id
              </code>{" "}
              — it links a failed call to the request log in your dashboard.
            </p>
            <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--color-border)]">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[var(--color-surface-2)] text-[var(--color-subtle)]">
                    <th className="px-4 py-2.5 font-medium">Code</th>
                    <th className="px-4 py-2.5 font-medium">HTTP</th>
                    <th className="px-4 py-2.5 font-medium">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {ERROR_CODES.map((item) => (
                    <tr key={item.code} className="border-t border-[var(--color-border)]">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--color-primary)]">
                        {item.code}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--color-muted)]">
                        {item.status}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-muted)]">
                        {item.meaning}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="rate-limits">
            <h2 className="text-xl font-semibold tracking-tight">Rate limits</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
              Limits are enforced per API key: a per-minute burst limit and a
              monthly request quota. A key&apos;s limit can be tightened in the
              dashboard; it never exceeds the limit of the API itself.
            </p>
            <div className="mt-4">
              <CodeBlock
                language="json"
                code={`{
  "headers": {
    "x-ratelimit-limit": "60",
    "x-ratelimit-remaining": "58",
    "x-ratelimit-reset": "1730000000"
  }
}`}
              />
            </div>
          </section>

          <section>
            <div className="flex items-start gap-3 rounded-2xl border border-[rgba(245,158,11,0.3)] bg-[rgba(245,158,11,0.07)] p-5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
              <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                Some APIs depend on third-party providers. When an upstream is
                unavailable the gateway returns{" "}
                <code className="font-mono text-[11px]">provider_error</code> or{" "}
                <code className="font-mono text-[11px]">provider_not_configured</code>{" "}
                and the call is not charged. Open the API page in your dashboard
                to see its current provider status.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/api-catalog"
                className="inline-flex items-center gap-1.5 text-sm text-[var(--color-primary)] hover:underline"
              >
                Browse the API catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
