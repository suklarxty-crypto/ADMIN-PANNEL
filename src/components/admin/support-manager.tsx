"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime } from "@/lib/utils";

type Ticket = {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  priority: string;
  status: string;
  reply: string | null;
  createdAt: string;
};

const STATUSES = ["all", "open", "in_progress", "resolved", "closed"] as const;

export function SupportManager() {
  const [status, setStatus] = React.useState<(typeof STATUSES)[number]>("open");
  const [search, setSearch] = React.useState("");
  const [rows, setRows] = React.useState<Ticket[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [replies, setReplies] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async (nextStatus: string, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status: nextStatus });
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/admin/tickets?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load tickets.");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(status, search);
  }, [load, status, search]);

  async function update(ticket: Ticket, nextStatus: string) {
    setBusy(ticket.id);
    try {
      const response = await fetch("/api/admin/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: ticket.id,
          status: nextStatus,
          reply: replies[ticket.id]?.trim() || undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Update failed.");
      toast.success(`Ticket marked as ${nextStatus.replace("_", " ")}.`);
      setReplies((current) => {
        const next = { ...current };
        delete next[ticket.id];
        return next;
      });
      await load(status, search);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUSES.map((filter) => (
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
            {filter.replace("_", " ")}
          </button>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => void load(status, search)}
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

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-subtle)]" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by subject or customer email"
          className="h-9 pl-8"
        />
      </div>

      {error ? (
        <Card className="border-[rgba(239,68,68,0.35)]">
          <CardContent className="p-4 text-xs text-[var(--color-danger)]">{error}</CardContent>
        </Card>
      ) : null}

      {!loading && rows.length === 0 ? (
        <EmptyState
          title="No support tickets"
          description="Customer support requests will appear here."
        />
      ) : null}

      <div className="space-y-3">
        {rows.map((row) => (
          <Card key={row.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{row.subject}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                    {row.userEmail} · {formatDateTime(row.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                    {row.priority}
                  </span>
                  <span className="rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                    {row.status.replace("_", " ")}
                  </span>
                </div>
              </div>

              <p className="whitespace-pre-wrap rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 text-xs leading-relaxed text-[var(--color-muted)]">
                {row.message}
              </p>

              {row.reply ? (
                <p className="whitespace-pre-wrap rounded-lg border border-[var(--color-border-strong)] p-3 text-xs leading-relaxed">
                  <span className="font-semibold">Support reply:</span> {row.reply}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-3 sm:flex-row sm:items-center">
                <Input
                  value={replies[row.id] ?? ""}
                  onChange={(event) =>
                    setReplies((current) => ({ ...current, [row.id]: event.target.value }))
                  }
                  placeholder="Reply to the customer"
                  maxLength={4000}
                  className="h-9"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void update(row, "in_progress")}
                    disabled={busy === row.id}
                  >
                    {busy === row.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    In progress
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => void update(row, "resolved")}
                    disabled={busy === row.id}
                  >
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void update(row, "closed")}
                    disabled={busy === row.id}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
