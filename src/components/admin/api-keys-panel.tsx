"use client";

import * as React from "react";
import { toast } from "sonner";
import { KeyRound, RotateCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { CopyButton, ConfirmDialog } from "@/components/shared";
import { formatNumber, relativeTime } from "@/lib/utils";

type ApiKeyRow = {
  id: string;
  name: string;
  prefix: string;
  status: string;
  rateLimitPerMinute: number;
  monthlyQuota: number | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  userId: string;
  userEmail: string;
  userName: string;
};

export function ApiKeysPanel() {
  const [rows, setRows] = React.useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [secretOpen, setSecretOpen] = React.useState(false);
  const [revokeTarget, setRevokeTarget] = React.useState<ApiKeyRow | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/api-keys", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load API keys.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function update(row: ApiKeyRow, payload: Record<string, unknown>) {
    setBusyId(row.id);
    try {
      const response = await fetch(`/api/admin/api-keys/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error ?? "Update failed");
      if (result.secret) {
        setSecret(result.secret);
        setSecretOpen(true);
        toast.success("New key generated — copy it now, it is not shown again.");
      } else {
        toast.success("API key updated");
      }
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not update the key.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(row: ApiKeyRow) {
    try {
      const response = await fetch(`/api/admin/api-keys/${row.id}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Delete failed");
      toast.success("API key deleted");
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not delete the key.",
      );
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      ) : null}

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={6} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No API keys issued"
            description="Customers create their own keys from the customer dashboard."
            icon={<KeyRound className="h-5 w-5" />}
            className="border-none bg-transparent"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Rate limit</TableHead>
                <TableHead>Quota</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <p className="text-xs font-medium">{row.name}</p>
                    <p className="font-mono text-[10px] text-[var(--color-subtle)]">
                      {row.prefix}••••••••
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-xs">{row.userName}</p>
                    <p className="text-[11px] text-[var(--color-subtle)]">
                      {row.userEmail}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {formatNumber(row.rateLimitPerMinute)}/min
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {row.monthlyQuota ?? "plan default"}
                  </TableCell>
                  <TableCell className="text-xs text-[var(--color-subtle)]">
                    {relativeTime(row.lastUsedAt)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === row.id}
                        onClick={() => update(row, { rotate: true })}
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Rotate
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          update(row, {
                            status: row.status === "disabled" ? "active" : "disabled",
                          })
                        }
                      >
                        {row.status === "disabled" ? "Enable" : "Disable"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[var(--color-danger)]"
                        onClick={() => setRevokeTarget(row)}
                      >
                        Revoke
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={secretOpen} onOpenChange={setSecretOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your new API key</DialogTitle>
            <DialogDescription>
              This is the only time the full key is shown. Store it somewhere safe.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] p-3">
            <code className="break-all font-mono text-xs text-[var(--color-foreground)]">
              {secret}
            </code>
          </div>
          <DialogFooter>
            <CopyButton value={secret ?? ""} label="Copy key" />
            <Button onClick={() => setSecretOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke this API key?"
        description="The key stops working immediately and cannot be restored. Create a new key instead if this is a rotation."
        confirmLabel="Revoke key"
        destructive
        onConfirm={async () => {
          if (!revokeTarget) return;
          await remove(revokeTarget);
          setRevokeTarget(null);
        }}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[var(--color-warning)]" />
            <CardTitle>Key hygiene</CardTitle>
          </div>
          <CardDescription className="mt-1">
            Only the HMAC-SHA-256 hash of every key is stored. Rotating a key
            invalidates the previous value immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="note">Operational note</Label>
          <Input id="note" readOnly value="Raw keys are never written to logs or the database." />
        </CardContent>
      </Card>
    </div>
  );
}
