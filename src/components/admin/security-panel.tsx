"use client";

import * as React from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { StatCard } from "@/components/shared";
import { formatDateTime } from "@/lib/utils";
import { turnstileSiteMode } from "@/lib/turnstile-shared";

type Attempt = {
  id: string;
  identifier: string;
  email: string | null;
  success: boolean;
  reason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

export function SecurityPanel() {
  const [attempts, setAttempts] = React.useState<Attempt[]>([]);
  const [stats, setStats] = React.useState({
    failedLast24h: 0,
    failedLastHour: 0,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [turnstileMode] = React.useState(() => turnstileSiteMode());

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/security", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setAttempts(payload.data ?? []);
      setStats(payload.stats ?? { failedLast24h: 0, failedLastHour: 0 });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load security data.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Failed logins (24h)"
          value={stats.failedLast24h}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Failed logins (1h)"
          value={stats.failedLastHour}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="warning"
          hint="Possible brute-force activity"
        />
        <StatCard
          label="Cloudflare Turnstile"
          value={
            turnstileMode === "live"
              ? "Enabled"
              : turnstileMode === "test"
                ? "Test mode"
                : "Not configured"
          }
          icon={<ShieldCheck className="h-5 w-5" />}
          tone={turnstileMode === "live" ? "success" : "warning"}
          hint="Captcha is mandatory on customer and admin sign-in"
        />
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recent login attempts</CardTitle>
            <CardDescription className="mt-1">
              Successful and failed sign-ins, with the originating address.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {error ? (
            <p className="px-4 py-3 text-sm text-[var(--color-danger)]">{error}</p>
          ) : loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={6} />
            </div>
          ) : attempts.length === 0 ? (
            <EmptyState
              title="No login attempts recorded"
              description="Sign-in activity will appear here."
              className="border-none bg-transparent"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Identifier</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((attempt) => (
                  <TableRow key={attempt.id}>
                    <TableCell className="text-xs">
                      {attempt.email ?? attempt.identifier}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={attempt.success ? "success" : "failed"}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-[var(--color-muted)]">
                      {attempt.reason ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {attempt.ipAddress ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-[var(--color-subtle)]">
                      {formatDateTime(attempt.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Protections in place</CardTitle>
          <CardDescription className="mt-1">
            Applied to every request handled by the platform
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {[
            ["Login rate limiting", "8 attempts per identifier per minute, 20 per IP."],
            ["Account lockout", "Requests are refused while the window is exhausted."],
            ["API key hashing", "HMAC-SHA-256 with a server-side pepper; keys are never stored in plaintext."],
            ["Provider secrets", "AES-256-GCM encryption with a key held outside the database."],
            ["SSRF protection", "Upstream hosts must match the provider allowlist and cannot be private addresses."],
            ["Secure headers", "HSTS, X-Content-Type-Options, Referrer-Policy and frame restrictions."],
            ["Audit trail", "Every privileged action is written to the audit log."],
            ["Session handling", "HTTP-only cookies, rotating sessions and sign-out on all devices."],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3"
            >
              <p className="text-xs font-medium text-[var(--color-foreground)]">
                {title}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-muted)]">
                {body}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
