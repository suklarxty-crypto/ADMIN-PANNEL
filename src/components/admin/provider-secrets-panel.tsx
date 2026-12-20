"use client";

import * as React from "react";
import { toast } from "sonner";
import { KeyRound, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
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
import { formatDateTime, relativeTime } from "@/lib/utils";

type Provider = {
  id: string;
  name: string;
  baseUrl: string;
  status: string;
  authMethod: string;
  lastTestedAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
};

type CredentialHint = { id: string; key: string; hint: string; updatedAt: string };

export function ProviderSecretsPanel() {
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Provider | null>(null);
  const [credentials, setCredentials] = React.useState<CredentialHint[]>([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({ key: "API_KEY", value: "", hint: "" });
  const [formError, setFormError] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/providers", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setProviders(payload.data ?? []);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load providers.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function openProvider(provider: Provider) {
    setSelected(provider);
    setForm({ key: "API_KEY", value: "", hint: "" });
    setFormError(null);
    setDialogOpen(true);
    try {
      const response = await fetch(`/api/admin/providers/${provider.id}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (response.ok) setCredentials(payload.data?.credentials ?? []);
    } catch {
      setCredentials([]);
    }
  }

  async function saveCredential(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    if (!form.value.trim()) {
      setFormError("Enter the secret value.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const response = await fetch(`/api/admin/providers/${selected.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Save failed");
      toast.success("Secret encrypted and stored");
      setForm({ key: "API_KEY", value: "", hint: "" });
      setCredentials(payload.data ?? []);
      await load();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not store the secret.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function test(provider: Provider) {
    setTesting(provider.id);
    try {
      const response = await fetch(`/api/admin/providers/${provider.id}`, {
        method: "PUT",
      });
      const payload = await response.json();
      if (payload.ok) toast.success(payload.message);
      else toast.error(payload.message ?? "Provider test failed");
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "The test request failed.",
      );
    } finally {
      setTesting(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={5} />
          </div>
        ) : providers.length === 0 ? (
          <EmptyState
            title="No providers configured"
            description="Create a provider first, then attach its encrypted credentials."
            icon={<Plug className="h-5 w-5" />}
            className="border-none bg-transparent"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Auth</TableHead>
                <TableHead>Last success</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {providers.map((provider) => (
                <TableRow key={provider.id}>
                  <TableCell>
                    <p className="text-xs font-medium">{provider.name}</p>
                    <p className="font-mono text-[10px] text-[var(--color-subtle)]">
                      {provider.baseUrl}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs capitalize text-[var(--color-muted)]">
                    {provider.authMethod.replace("_", " ")}
                  </TableCell>
                  <TableCell className="text-xs text-[var(--color-subtle)]">
                    {relativeTime(provider.lastSuccessAt)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={provider.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void test(provider)}
                        disabled={testing === provider.id}
                      >
                        {testing === provider.id ? "Testing…" : "Test"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openProvider(provider)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Secrets
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {error ? (
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>How secrets are protected</CardTitle>
          <CardDescription className="mt-1">
            Provider credentials are encrypted with AES-256-GCM before they reach
            Postgres. The encryption key lives in the environment, never in the
            database, and existing values are never displayed in clear text.
          </CardDescription>
        </CardHeader>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selected ? `${selected.name} secrets` : "Provider secrets"}
            </DialogTitle>
            <DialogDescription>
              Stored values are write-only. Updating a key replaces the previous
              value.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              {credentials.length === 0 ? (
                <p className="text-xs text-[var(--color-subtle)]">
                  No credentials stored for this provider yet.
                </p>
              ) : (
                credentials.map((credential) => (
                  <div
                    key={credential.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2"
                  >
                    <div>
                      <p className="font-mono text-[11px]">{credential.key}</p>
                      <p className="text-[10px] text-[var(--color-subtle)]">
                        {credential.hint} · updated{" "}
                        {formatDateTime(credential.updatedAt)}
                      </p>
                    </div>
                    <StatusBadge status="active" />
                  </div>
                ))
              )}
            </div>

            <form onSubmit={saveCredential} className="space-y-3">
              <div>
                <Label htmlFor="secret-key">Key</Label>
                <Select
                  id="secret-key"
                  value={form.key}
                  onChange={(event) =>
                    setForm({ ...form, key: event.target.value })
                  }
                >
                  {["API_KEY", "AUTHORIZATION", "SECRET", "HEADER"].map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="secret-value">Secret value</Label>
                <Input
                  id="secret-value"
                  type="password"
                  value={form.value}
                  onChange={(event) =>
                    setForm({ ...form, value: event.target.value })
                  }
                  placeholder="Paste the provider secret"
                />
              </div>
              <div>
                <Label htmlFor="secret-hint">Hint (optional)</Label>
                <Input
                  id="secret-hint"
                  value={form.hint}
                  onChange={(event) =>
                    setForm({ ...form, hint: event.target.value })
                  }
                  placeholder="sk_live_••••1234"
                />
              </div>
              {formError ? (
                <p className="text-xs text-[var(--color-danger)]">{formError}</p>
              ) : null}
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Encrypting…" : "Encrypt and store secret"}
              </Button>
            </form>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
