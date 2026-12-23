"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";

type ApiPricingRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: string;
  pricePaise: number;
  requestQuota: number;
  dailyLimit: number;
  monthlyLimit: number;
  pricing: { durationDays: number; status: string } | null;
};

type Override = {
  id: string;
  userId: string;
  apiId: string;
  dailyLimit: number | null;
  monthlyLimit: number | null;
  requestQuota: number | null;
  note: string | null;
  customerName: string;
  customerEmail: string;
};

type Customer = { id: string; name: string; email: string };

export function PricingManager() {
  const [rows, setRows] = React.useState<ApiPricingRow[]>([]);
  const [overrides, setOverrides] = React.useState<Override[]>([]);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [edits, setEdits] = React.useState<Record<string, { price: string; quota: string; daily: string; monthly: string }>>({});
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const [customerId, setCustomerId] = React.useState("");
  const [apiId, setApiId] = React.useState("");
  const [quota, setQuota] = React.useState("10000");
  const [daily, setDaily] = React.useState("1000");
  const [monthly, setMonthly] = React.useState("10000");
  const [note, setNote] = React.useState("");
  const [savingOverride, setSavingOverride] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pricingResponse, customersResponse] = await Promise.all([
        fetch("/api/admin/pricing", { cache: "no-store" }),
        fetch("/api/admin/customers", { cache: "no-store" }),
      ]);
      const pricingPayload = await pricingResponse.json();
      if (!pricingResponse.ok) {
        throw new Error(pricingPayload?.error ?? "Could not load pricing.");
      }
      const apis: ApiPricingRow[] = pricingPayload.data.apis ?? [];
      setRows(apis);
      setOverrides(pricingPayload.data.overrides ?? []);
      const next: Record<string, { price: string; quota: string; daily: string; monthly: string }> = {};
      for (const api of apis) {
        next[api.id] = {
          price: String(api.pricePaise / 100),
          quota: String(api.requestQuota ?? 0),
          daily: String(api.dailyLimit ?? 0),
          monthly: String(api.monthlyLimit ?? 0),
        };
      }
      setEdits(next);
      if (customersResponse.ok) {
        const payload = await customersResponse.json();
        setCustomers(payload.data ?? []);
      }
      setApiId((current) => current || apis[0]?.id || "");
      setCustomerId((current) => current || (customersResponse.ok ? "" : ""));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load pricing.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function save(row: ApiPricingRow) {
    const edit = edits[row.id];
    if (!edit) return;
    const pricePaise = Math.round(Number(edit.price || "0") * 100);
    if (!Number.isFinite(pricePaise) || pricePaise < 0) {
      toast.error("Enter a valid price.");
      return;
    }
    setSavingId(row.id);
    try {
      const response = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiId: row.id,
          pricePaise,
          requestQuota: Number(edit.quota || "0"),
          dailyLimit: Number(edit.daily || "0"),
          monthlyLimit: Number(edit.monthly || "0"),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not save pricing.");
      toast.success(`Pricing updated for ${row.name}.`);
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save pricing.");
    } finally {
      setSavingId(null);
    }
  }

  async function saveOverride(event: React.FormEvent) {
    event.preventDefault();
    if (!customerId || !apiId) {
      toast.error("Select a customer and an API.");
      return;
    }
    setSavingOverride(true);
    try {
      const response = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: customerId,
          apiId,
          requestQuota: Number(quota || "0"),
          dailyLimit: Number(daily || "0"),
          monthlyLimit: Number(monthly || "0"),
          note: note.trim() || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not save the limit.");
      toast.success("Customer limit saved.");
      setNote("");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save the limit.");
    } finally {
      setSavingOverride(false);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <Card>
          <CardContent className="p-4 text-xs text-[var(--color-danger)]">{error}</CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Per-API pricing</CardTitle>
            <CardDescription className="mt-1">
              Prices in INR. These values are read server-side during a wallet purchase.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--color-muted)]" />
            </div>
          ) : rows.length === 0 ? (
            <EmptyState title="No APIs in the catalogue" description="Create an API first." />
          ) : (
            rows.map((row) => {
              const edit = edits[row.id] ?? { price: "0", quota: "0", daily: "0", monthly: "0" };
              return (
                <div
                  key={row.id}
                  className="grid gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 sm:grid-cols-[1.4fr_repeat(4,0.7fr)_auto] sm:items-end"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{row.name}</p>
                    <p className="font-mono text-[10px] text-[var(--color-subtle)]">
                      /{row.slug} · {row.category}
                    </p>
                  </div>
                  <div>
                    <Label className="text-[10px]">Price (₹)</Label>
                    <Input
                      className="h-8"
                      type="number"
                      min={0}
                      step="0.01"
                      value={edit.price}
                      onChange={(event) =>
                        setEdits((current) => ({
                          ...current,
                          [row.id]: { ...edit, price: event.target.value },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <Label className="text-[10px]">Quota</Label>
                    <Input
                      className="h-8"
                      type="number"
                      min={0}
                      value={edit.quota}
                      onChange={(event) =>
                        setEdits((current) => ({
                          ...current,
                          [row.id]: { ...edit, quota: event.target.value },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <Label className="text-[10px]">Daily</Label>
                    <Input
                      className="h-8"
                      type="number"
                      min={0}
                      value={edit.daily}
                      onChange={(event) =>
                        setEdits((current) => ({
                          ...current,
                          [row.id]: { ...edit, daily: event.target.value },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <Label className="text-[10px]">Monthly</Label>
                    <Input
                      className="h-8"
                      type="number"
                      min={0}
                      value={edit.monthly}
                      onChange={(event) =>
                        setEdits((current) => ({
                          ...current,
                          [row.id]: { ...edit, monthly: event.target.value },
                        }))
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => void save(row)}
                    disabled={savingId === row.id}
                  >
                    {savingId === row.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="h-fit">
          <CardHeader>
            <div>
              <CardTitle>Customer limit override</CardTitle>
              <CardDescription className="mt-1">
                Overrides are evaluated before API and catalogue defaults.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveOverride} className="space-y-3">
              <div>
                <Label>Customer</Label>
                <Select value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                  <option value="">Select a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} — {customer.email}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>API</Label>
                <Select value={apiId} onChange={(event) => setApiId(event.target.value)}>
                  {rows.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-[10px]">Quota</Label>
                  <Input type="number" min={0} value={quota} onChange={(event) => setQuota(event.target.value)} />
                </div>
                <div>
                  <Label className="text-[10px]">Daily</Label>
                  <Input type="number" min={0} value={daily} onChange={(event) => setDaily(event.target.value)} />
                </div>
                <div>
                  <Label className="text-[10px]">Monthly</Label>
                  <Input type="number" min={0} value={monthly} onChange={(event) => setMonthly(event.target.value)} />
                </div>
              </div>
              <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note (optional)" maxLength={300} />
              <Button type="submit" className="w-full" disabled={savingOverride}>
                {savingOverride ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save override
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Existing overrides</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {overrides.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--color-muted)]">
                No customer overrides yet.
              </p>
            ) : (
              overrides.map((row) => (
                <div
                  key={row.id}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2"
                >
                  <p className="text-xs font-medium">
                    {row.customerName}{" "}
                    <span className="font-normal text-[var(--color-subtle)]">
                      · {row.customerEmail}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[var(--color-muted)]">
                    Quota {row.requestQuota ?? "—"} · daily {row.dailyLimit ?? "—"} · monthly{" "}
                    {row.monthlyLimit ?? "—"}
                  </p>
                  {row.note ? (
                    <p className="mt-0.5 text-[10px] text-[var(--color-subtle)]">{row.note}</p>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
