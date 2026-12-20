"use client";

import * as React from "react";
import { toast } from "sonner";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared";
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
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { ConfirmDialog, CopyButton } from "@/components/shared";
import { formatDate, relativeTime } from "@/lib/utils";

type KeyRow = {
  id: string;
  name: string;
  prefix: string;
  status: string;
  rateLimitPerMinute: number;
  monthlyQuota: number | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  requests: number;
};

export default function CustomerApiKeysPage() {
  const [rows, setRows] = React.useState<KeyRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [secretOpen, setSecretOpen] = React.useState(false);
  const [revokeTarget, setRevokeTarget] = React.useState<KeyRow | null>(null);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/customer/api-keys", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load keys");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load keys");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setFormError("Give the key a name so you can recognise it later.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const response = await fetch("/api/customer/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), apiIds: [] }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not create key");
      setSecret(payload.secret);
      setSecretOpen(true);
      setName("");
      setDialogOpen(false);
      await load(true);
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not create the key.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function revoke(row: KeyRow) {
    try {
      const response = await fetch("/api/customer/api-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not revoke the key");
      toast.success("API key revoked");
      setRevokeTarget(null);
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not revoke the key.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="API keys"
        description="Keys authenticate your gateway requests. The full value is shown once, when it is created."
        actions={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New API key
          </Button>
        }
      />

      {error ? (
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={4} />
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No API keys yet"
              description="Create a key to start calling the gateway."
              icon={<KeyRound className="h-5 w-5" />}
              className="border-none bg-transparent"
              action={
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  New API key
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Prefix</TableHead>
                  <TableHead>Requests</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-xs font-medium">{row.name}</TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {row.prefix}••••••••
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">{row.requests}</TableCell>
                    <TableCell className="text-xs text-[var(--color-subtle)]">
                      {row.expiresAt ? formatDate(row.expiresAt) : "Never"}
                    </TableCell>
                    <TableCell className="text-xs text-[var(--color-subtle)]">
                      {relativeTime(row.lastUsedAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[var(--color-danger)]"
                        onClick={() => setRevokeTarget(row)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an API key</DialogTitle>
            <DialogDescription>
              The key inherits the access of your active plan. Name it so your
              team knows where it is used.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="space-y-4">
            <div>
              <Label htmlFor="key-name">Key name</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Production backend"
                required
              />
            </div>
            {formError ? (
              <p className="text-xs text-[var(--color-danger)]">{formError}</p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Creating…" : "Create key"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={secretOpen} onOpenChange={setSecretOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your new API key</DialogTitle>
            <DialogDescription>
              This is the only time the complete key is shown.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] p-3">
            <code className="break-all font-mono text-xs">{secret}</code>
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
        description="Requests using this key will start failing immediately. This cannot be undone."
        confirmLabel="Revoke key"
        destructive
        onConfirm={async () => {
          if (revokeTarget) await revoke(revokeTarget);
        }}
      />
    </div>
  );
}
