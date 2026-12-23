"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime, formatNumber } from "@/lib/utils";

type Deposit = {
  id: string;
  amount: number;
  currency: string;
  method: string;
  utr: string;
  referenceId: string | null;
  payerName: string | null;
  note: string | null;
  status: string;
  adminNote: string | null;
  hasScreenshot: boolean;
  creditedAt: string | null;
  createdAt: string;
  customerName: string;
  customerEmail: string;
};

const FILTERS = ["pending", "approved", "rejected", "all"] as const;

function inr(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

export function DepositsManager() {
  const [status, setStatus] = React.useState<(typeof FILTERS)[number]>("pending");
  const [rows, setRows] = React.useState<Deposit[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async (next: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/deposits?status=${next}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load deposits.");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load deposits.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(status);
  }, [load, status]);

  async function review(id: string, action: "approve" | "reject") {
    if (action === "reject" && !(notes[id] ?? "").trim()) {
      toast.error("Add a note explaining why this deposit is rejected.");
      return;
    }
    setBusy(id);
    try {
      const response = await fetch("/api/admin/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          depositId: id,
          action,
          note: notes[id]?.trim() || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Review failed.");
      toast.success(
        action === "approve"
          ? `Approved — wallet credited. New balance ${inr(payload.data.balance)}.`
          : "Deposit rejected.",
      );
      setNotes((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      await load(status);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Review failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setStatus(filter)}
            className={
              status === filter
                ? "rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium capitalize text-white"
                : "rounded-lg border border-[var(--color-border-strong)] px-3 py-1.5 text-xs font-medium capitalize text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
            }
          >
            {filter}
          </button>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => void load(status)}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh
        </Button>
      </div>

      {error ? (
        <Card className="border-[rgba(239,68,68,0.35)]">
          <CardContent className="p-4 text-xs text-[var(--color-danger)]">{error}</CardContent>
        </Card>
      ) : null}

      {!loading && rows.length === 0 ? (
        <EmptyState
          title={status === "pending" ? "No deposits awaiting review" : "No deposits found"}
          description={
            status === "pending"
              ? "New UPI deposit requests will appear here."
              : "Try a different status filter."
          }
        />
      ) : null}

      <div className="space-y-3">
        {rows.map((row) => (
          <Card key={row.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {inr(row.amount)}{" "}
                    <span className="font-normal text-[var(--color-subtle)]">
                      · {row.method.toUpperCase()}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                    UTR <span className="font-mono">{row.utr}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                    {row.customerName} · {maskEmail(row.customerEmail)} ·{" "}
                    {formatDateTime(row.createdAt)}
                  </p>
                  {row.payerName ? (
                    <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                      Payer: {row.payerName}
                    </p>
                  ) : null}
                  {row.note ? (
                    <p className="mt-1 text-[11px] text-[var(--color-muted)]">
                      Customer note: {row.note}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      row.status === "approved"
                        ? "rounded-full bg-[rgba(34,197,94,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-success)]"
                        : row.status === "rejected"
                          ? "rounded-full bg-[rgba(239,68,68,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-danger)]"
                          : "rounded-full bg-[rgba(245,158,11,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-warning)]"
                    }
                  >
                    {row.status}
                  </span>
                  {row.hasScreenshot ? (
                    <a
                      href={`/api/admin/deposits/${row.id}/screenshot`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border-strong)] px-2 py-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                    >
                      <Eye className="h-3 w-3" />
                      Screenshot
                    </a>
                  ) : null}
                </div>
              </div>

              {row.adminNote ? (
                <p className="text-[11px] text-[var(--color-subtle)]">
                  Review note: {row.adminNote}
                </p>
              ) : null}

              {row.status === "pending" ? (
                <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-3 sm:flex-row sm:items-center">
                  <Input
                    value={notes[row.id] ?? ""}
                    onChange={(event) =>
                      setNotes((current) => ({ ...current, [row.id]: event.target.value }))
                    }
                    placeholder="Review note (required to reject)"
                    maxLength={500}
                    className="h-9"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => void review(row.id, "approve")}
                      disabled={busy === row.id}
                    >
                      {busy === row.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void review(row.id, "reject")}
                      disabled={busy === row.id}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              ) : null}

              {row.creditedAt ? (
                <p className="text-[11px] text-[var(--color-success)]">
                  Credited {formatDateTime(row.creditedAt)} · +
                  {formatNumber(row.amount / 100)} INR
                </p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
