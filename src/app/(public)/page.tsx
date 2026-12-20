import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CreditCard,
  Gauge,
  KeyRound,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDashboardStats } from "@/lib/stats";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: TerminalSquare,
    title: "One gateway, every API",
    body: "Route weather, business and developer APIs through a single authenticated endpoint with consistent JSON responses.",
  },
  {
    icon: KeyRound,
    title: "Keys you control",
    body: "Issue scoped API keys, rotate them instantly and revoke access without touching your integration.",
  },
  {
    icon: CreditCard,
    title: "Credits and plans",
    body: "Plans, quotas and a credit ledger with full auditability. Failed requests are never charged.",
  },
  {
    icon: Gauge,
    title: "Rate limits built in",
    body: "Per-minute, per-day and per-month limits enforced at the edge of the gateway for every key.",
  },
  {
    icon: ShieldCheck,
    title: "Secrets stay secret",
    body: "Upstream provider credentials are encrypted with AES-256-GCM and never leave the server.",
  },
  {
    icon: Boxes,
    title: "Operational clarity",
    body: "Every request is logged with latency, credits charged and outcome, searchable and exportable.",
  },
];

export default async function LandingPage() {
  const stats = await getDashboardStats(30);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-[var(--color-border)]">
        <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(59,130,246,0.22),transparent_65%)] blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 py-1 text-[11px] font-medium text-[var(--color-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
              {stats.metrics.activeApis} APIs live ·{" "}
              {formatNumber(stats.metrics.totalRequests)} requests served
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              <span className="text-gradient">One API layer</span> for every
              integration you sell.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--color-muted)]">
              Zenith API Cloud puts your upstream providers behind a single
              gateway: unified authentication, quotas, credits, billing and
              analytics — without you writing another integration.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/register">
                  Start building <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/api-catalog">Browse the catalog</Link>
              </Button>
            </div>
          </div>

          <Card className="mt-14 overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-2.5">
                <span className="font-mono text-[11px] text-[var(--color-subtle)]">
                  curl https://api.zenith.cloud/api/v1/weather
                </span>
                <span className="text-[11px] text-[var(--color-success)]">
                  200 OK · 1 credit
                </span>
              </div>
              <pre className="overflow-x-auto px-4 py-4 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
{`{
  "data": {
    "latitude": 28.61,
    "longitude": 77.21,
    "current": { "temperature": 31.4, "humidity": 58 }
  },
  "meta": {
    "request_id": "5f0f...",
    "api": "weather",
    "credits_used": 1,
    "credits_remaining": 249
  }
}`}
              </pre>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card key={feature.title} className="h-full">
              <CardContent className="p-5">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[rgba(59,130,246,0.12)] text-[var(--color-primary)]">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold">{feature.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                  {feature.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6">
          <h2 className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Ready to sell APIs instead of maintaining them?
          </h2>
          <p className="max-w-lg text-sm text-[var(--color-muted)]">
            Create an account, generate an API key and make your first request
            in under a minute.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/register">Create your account</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
