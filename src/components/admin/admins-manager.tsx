"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, ShieldCheck, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime } from "@/lib/utils";

type AdminRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  banned: boolean;
  createdAt: string;
  role: string;
  extraModules: string[];
  effectiveModules: string[];
};

type ModuleDef = {
  key: string;
  label: string;
  description: string;
  group: string;
  ownerOnly?: boolean;
};

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Owner / Super Admin",
  admin: "Admin",
  support: "Support Admin",
  payment_admin: "Payment Admin",
  viewer: "Viewer",
};

export function AdminsManager() {
  const [rows, setRows] = React.useState<AdminRow[]>([]);
  const [modules, setModules] = React.useState<ModuleDef[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState("admin");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [creating, setCreating] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/admins", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load admins.");
      setRows(payload.data ?? []);
      setModules(payload.modules ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load admins.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setCreating(true);
    try {
      const response = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          modules: selected,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not create the admin.");
      }
      toast.success(`${payload.data.email} can now sign in to the admin panel.`);
      setName("");
      setEmail("");
      setPassword("");
      setSelected([]);
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not create the admin.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleModule(row: AdminRow, moduleKey: string) {
    if (row.role === "super_admin") {
      toast.error("The owner already has every module.");
      return;
    }
    setBusyId(row.id);
    try {
      const isExtra = row.extraModules.includes(moduleKey);
      const response = await fetch("/api/admin/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: row.id,
          moduleKey,
          action: isExtra ? "revoke" : "grant",
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not update access.");
      toast.success(isExtra ? "Module revoked." : "Module granted.");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not update access.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <Card>
          <CardContent className="p-4 text-xs text-[var(--color-danger)]">{error}</CardContent>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="h-fit">
          <CardContent className="space-y-3 p-5">
            <div>
              <p className="text-sm font-semibold">Add an admin</p>
              <p className="mt-1 text-[11px] text-[var(--color-muted)]">
                The new admin can sign in immediately. Extra modules are granted on top
                of the role defaults.
              </p>
            </div>
            <form onSubmit={create} className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="admin@ansh-aft.test"
                />
              </div>
              <div>
                <Label>Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={10}
                  maxLength={128}
                  placeholder="At least 10 chars, upper, lower, number, symbol"
                />
              </div>
              <div>
                <Label>Role</Label>
                <Select value={role} onChange={(event) => setRole(event.target.value)}>
                  <option value="admin">Admin</option>
                  <option value="support">Support Admin</option>
                  <option value="payment_admin">Payment Admin</option>
                  <option value="viewer">Viewer</option>
                  <option value="super_admin">Owner / Super Admin</option>
                </Select>
              </div>

              <div>
                <Label>Extra modules</Label>
                <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-2">
                  {modules
                    .filter((module) => !module.ownerOnly)
                    .map((module) => {
                      const checked = selected.includes(module.key);
                      return (
                        <label
                          key={module.key}
                          className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 text-[11px] hover:bg-white/[0.04]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelected((current) =>
                                checked
                                  ? current.filter((key) => key !== module.key)
                                  : [...current, module.key],
                              )
                            }
                            className="mt-0.5 accent-[var(--color-primary)]"
                          />
                          <span>
                            <span className="font-medium">{module.label}</span>
                            <span className="block text-[10px] text-[var(--color-subtle)]">
                              {module.description}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={creating}>
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Create admin
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--color-muted)]">{rows.length} admin account(s)</p>
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh
            </Button>
          </div>

          {!loading && rows.length === 0 ? (
            <EmptyState
              icon={<UserCog className="h-5 w-5" />}
              title="No admin accounts"
              description="Create the first administrator with the form."
            />
          ) : null}

          {rows.map((row) => (
            <Card key={row.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {row.name}{" "}
                      <span className="text-[10px] font-normal text-[var(--color-subtle)]">
                        {row.email}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
                      {ROLE_LABELS[row.role] ?? row.role} · created{" "}
                      {formatDateTime(row.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] uppercase text-[var(--color-subtle)]">
                      {row.emailVerified ? "verified" : "unverified"}
                    </span>
                    <span
                      className={
                        row.twoFactorEnabled
                          ? "rounded-full bg-[rgba(34,197,94,0.12)] px-2 py-0.5 text-[10px] uppercase text-[var(--color-success)]"
                          : "rounded-full bg-[rgba(245,158,11,0.12)] px-2 py-0.5 text-[10px] uppercase text-[var(--color-warning)]"
                      }
                    >
                      {row.twoFactorEnabled ? "2FA on" : "2FA off"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {modules.map((module) => {
                    const granted = row.effectiveModules.includes(module.key);
                    const extra = row.extraModules.includes(module.key);
                    return (
                      <button
                        key={module.key}
                        type="button"
                        disabled={
                          busyId === row.id ||
                          row.role === "super_admin" ||
                          (granted && !extra)
                        }
                        onClick={() => void toggleModule(row, module.key)}
                        title={module.description}
                        className={
                          granted
                            ? extra
                              ? "rounded-md border border-[var(--color-primary)]/60 bg-[rgba(59,130,246,0.14)] px-2 py-0.5 text-[10px] text-[var(--color-foreground)]"
                              : "rounded-md border border-[var(--color-border)] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[var(--color-muted)]"
                            : "rounded-md border border-dashed border-[var(--color-border)] px-2 py-0.5 text-[10px] text-[var(--color-subtle)] hover:border-[var(--color-primary)]/50"
                        }
                      >
                        {granted ? (
                          <ShieldCheck className="mr-1 inline h-2.5 w-2.5" />
                        ) : null}
                        {module.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[var(--color-subtle)]">
                  Filled chips come from the role. Highlighted chips are extra grants and
                  can be revoked; dashed chips can be granted to this admin.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
