"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Network, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime } from "@/lib/utils";

type Entry = {
  id: string;
  ip: string;
  label: string | null;
  scope: string;
  enabled: boolean;
  lastSeenAt: string | null;
  createdAt: string;
};

export function IpAllowlistManager() {
  const [rows, setRows] = React.useState<Entry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [ip, setIp] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [scope, setScope] = React.useState("all");
  const [saving, setSaving] = React.useState(false);
  const [removing, setRemoving] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/ip-allowlist", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load the allowlist.");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the allowlist.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/admin/ip-allowlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: ip.trim(), label: label.trim() || null, scope }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not add the IP.");
      toast.success("IP added. Admin sign-in is now restricted to the allowlist.");
      setIp("");
      setLabel("");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not add the IP.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Entry) {
    setRemoving(row.id);
    try {
      const response = await fetch(`/api/admin/ip-allowlist?id=${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not remove the IP.");
      toast.success("IP removed.");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not remove the IP.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
      <Card className="h-fit">
        <CardContent className="space-y-3 p-5">
          <p className="text-sm font-semibold">Add an allowed IP</p>
          <div className="flex gap-2 rounded-lg border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.08)] p-3 text-[11px] text-[var(--color-warning)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Once the list contains an enabled entry, admins can only sign in from a
              listed IP. Confirm your current IP is correct before saving.
            </p>
          </div>
          <form onSubmit={add} className="space-y-3">
            <div>
              <Label>IP address</Label>
              <Input
                value={ip}
                onChange={(event) => setIp(event.target.value)}
                placeholder="203.0.113.10"
                required
                minLength={3}
                maxLength={64}
              />
            </div>
            <div>
              <Label>Label (optional)</Label>
              <Input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Office network"
                maxLength={120}
              />
            </div>
            <div>
              <Label>Scope</Label>
              <Select value={scope} onChange={(event) => setScope(event.target.value)}>
                <option value="all">All admins</option>
                <option value="owner">Owner only</option>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add to allowlist
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[var(--color-muted)]">{rows.length} IP entr(ies)</p>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </Button>
        </div>

        {error ? (
          <Card>
            <CardContent className="p-4 text-xs text-[var(--color-danger)]">{error}</CardContent>
          </Card>
        ) : null}

        {!loading && rows.length === 0 ? (
          <EmptyState
            icon={<Network className="h-5 w-5" />}
            title="Allowlist is empty"
            description="Admin sign-in is currently allowed from any IP address."
          />
        ) : null}

        {rows.map((row) => (
          <Card key={row.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium">{row.ip}</p>
                <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
                  {row.label ?? "No label"} · scope {row.scope} · added{" "}
                  {formatDateTime(row.createdAt)}
                </p>
                <p className="text-[10px] text-[var(--color-subtle)]">
                  Last used {formatDateTime(row.lastSeenAt)}
                </p>
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={() => void remove(row)}
                disabled={removing === row.id}
              >
                {removing === row.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Remove
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
