"use client";

import * as React from "react";
import { toast } from "sonner";
import { Coins, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { formatDateTime, formatNumber } from "@/lib/utils";

type Transaction = {
  id: string;
  userId: string;
  userEmail: string;
  amount: number;
  balanceAfter: number;
  type: string;
  reason: string;
  createdAt: string;
};

type Balance = {
  user_id: string;
  email: string;
  balance: number;
};

export function CreditsPanel() {
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [balances, setBalances] = React.useState<Balance[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    userId: "",
    amount: "",
    reason: "",
  });

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/credits", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setTransactions(payload.data ?? []);
      setBalances(payload.balances ?? []);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load credit data.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function adjust(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const amount = Number(form.amount);
    if (!form.userId) {
      setFormError("Choose a customer.");
      return;
    }
    if (!Number.isFinite(amount) || amount === 0) {
      setFormError("Enter a non-zero amount. Negative values deduct credits.");
      return;
    }
    if (form.reason.trim().length < 3) {
      setFormError("A reason is required for every manual adjustment.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Adjustment failed");
      toast.success(`Balance updated to ${payload.data.balance} credits`);
      setForm({ userId: "", amount: "", reason: "" });
      await load();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not adjust credits.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const rows = transactions.filter((row) =>
      search.trim()
        ? Object.values(row).some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
          )
        : true,
    );
    const header = "id,customer,amount,balance_after,type,reason,created_at";
    const body = rows
      .map((row) =>
        [
          row.id,
          row.userEmail,
          row.amount,
          row.balanceAfter,
          row.type,
          `"${row.reason.replace(/"/g, '""')}"`,
          row.createdAt,
        ].join(","),
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `zenith-credits-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const filtered = transactions.filter((row) =>
    search.trim()
      ? Object.values(row).some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
      : true,
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Credit ledger</CardTitle>
              <CardDescription className="mt-1">
                Every grant, deduction and manual adjustment
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="border-b border-[var(--color-border)] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or reason…"
                  className="pl-9"
                />
              </div>
            </div>
            {error ? (
              <p className="px-4 py-3 text-sm text-[var(--color-danger)]">{error}</p>
            ) : loading ? (
              <div className="p-4">
                <LoadingSkeleton rows={6} />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                title="No credit transactions"
                description="Credits granted or consumed will appear here."
                className="border-none bg-transparent"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.slice(0, 100).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs">{row.userEmail}</TableCell>
                      <TableCell
                        className={
                          row.amount >= 0
                            ? "text-xs tabular-nums text-[var(--color-success)]"
                            : "text-xs tabular-nums text-[var(--color-danger)]"
                        }
                      >
                        {row.amount > 0 ? "+" : ""}
                        {row.amount}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {row.balanceAfter}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={row.type === "usage" ? "pending" : "active"} />
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate text-xs text-[var(--color-muted)]">
                        {row.reason}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-subtle)]">
                        {formatDateTime(row.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Adjust credits</CardTitle>
            </div>
            <CardDescription className="mt-1">
              Every adjustment is written to the ledger with your reason.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={adjust} className="space-y-3">
              <div>
                <Label htmlFor="credit-customer">Customer</Label>
                <Select
                  id="credit-customer"
                  value={form.userId}
                  onChange={(event) =>
                    setForm({ ...form, userId: event.target.value })
                  }
                >
                  <option value="">Select a customer…</option>
                  {balances.map((balance) => (
                    <option key={balance.user_id} value={balance.user_id}>
                      {balance.email} ({balance.balance})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="credit-amount">Amount</Label>
                <Input
                  id="credit-amount"
                  type="number"
                  placeholder="100 or -50"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="credit-reason">Reason</Label>
                <Textarea
                  id="credit-reason"
                  placeholder="Goodwill credit for incident INC-1042"
                  value={form.reason}
                  onChange={(event) =>
                    setForm({ ...form, reason: event.target.value })
                  }
                />
              </div>
              {formError ? (
                <p className="text-xs text-[var(--color-danger)]">{formError}</p>
              ) : null}
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Applying…" : "Apply adjustment"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Balances</CardTitle>
            <CardDescription className="mt-1">
              {formatNumber(balances.length)} accounts hold credits
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[320px] space-y-2 overflow-y-auto">
            {balances.length === 0 ? (
              <p className="text-xs text-[var(--color-subtle)]">
                No credit balances yet.
              </p>
            ) : (
              balances.slice(0, 30).map((balance) => (
                <div
                  key={balance.user_id}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <span className="min-w-0 truncate text-[var(--color-muted)]">
                    {balance.email}
                  </span>
                  <span className="tabular-nums">{balance.balance}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
