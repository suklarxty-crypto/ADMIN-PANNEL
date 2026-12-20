"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/primitives";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

type Maintenance = {
  enabled: boolean;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  allowlistPaths: string[];
  endpointMessages: Record<string, string>;
};

export function MaintenancePanel() {
  const [config, setConfig] = React.useState<Maintenance | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [paths, setPaths] = React.useState("");
  const [messages, setMessages] = React.useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/maintenance", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      const data: Maintenance = payload.data;
      setConfig(data);
      setPaths((data.allowlistPaths ?? []).join("\n"));
      setMessages(
        Object.entries(data.endpointMessages ?? {})
          .map(([key, value]) => `${key}=${value}`)
          .join("\n"),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!config) return;
    setSaving(true);
    setError(null);
    try {
      const endpointMessages: Record<string, string> = {};
      for (const line of messages.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const index = trimmed.indexOf("=");
        if (index === -1) continue;
        endpointMessages[trimmed.slice(0, index).trim()] = trimmed
          .slice(index + 1)
          .trim();
      }

      const response = await fetch("/api/admin/maintenance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: config.enabled,
          title: config.title,
          description: config.description,
          startsAt: config.startsAt,
          endsAt: config.endsAt,
          allowlistPaths: paths
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          endpointMessages,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Save failed");
      toast.success(
        config.enabled
          ? "Maintenance mode is now live"
          : "Maintenance mode is now disabled",
      );
      await load();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not save settings.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--color-muted)]">Loading settings…</p>;
  }

  if (!config) {
    return (
      <p className="text-sm text-[var(--color-danger)]">
        {error ?? "Could not load maintenance settings."}
      </p>
    );
  }

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <div>
            <CardTitle>Maintenance mode</CardTitle>
            <CardDescription className="mt-1">
              When enabled, every request except the allowlisted paths returns a
              maintenance response.
            </CardDescription>
          </div>
          <StatusBadge status={config.enabled ? "active" : "inactive"} />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
            <div>
              <p className="text-xs font-medium">Enable maintenance mode</p>
              <p className="text-[11px] text-[var(--color-muted)]">
                Applies immediately across the platform.
              </p>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, enabled: checked })
              }
              aria-label="Enable maintenance mode"
            />
          </div>

          <div>
            <Label htmlFor="maint-title">Title</Label>
            <Input
              id="maint-title"
              value={config.title}
              onChange={(event) =>
                setConfig({ ...config, title: event.target.value })
              }
              required
            />
          </div>

          <div>
            <Label htmlFor="maint-description">Description</Label>
            <Textarea
              id="maint-description"
              value={config.description}
              onChange={(event) =>
                setConfig({ ...config, description: event.target.value })
              }
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="maint-start">Starts at</Label>
              <Input
                id="maint-start"
                type="datetime-local"
                onChange={(event) =>
                  setConfig({
                    ...config,
                    startsAt: event.target.value
                      ? new Date(event.target.value).toISOString()
                      : null,
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="maint-end">Ends at</Label>
              <Input
                id="maint-end"
                type="datetime-local"
                onChange={(event) =>
                  setConfig({
                    ...config,
                    endsAt: event.target.value
                      ? new Date(event.target.value).toISOString()
                      : null,
                  })
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="maint-paths">Allowlisted paths (one per line)</Label>
            <Textarea
              id="maint-paths"
              value={paths}
              onChange={(event) => setPaths(event.target.value)}
              placeholder={"/login\n/pricing"}
            />
          </div>

          <div>
            <Label htmlFor="maint-messages">
              Endpoint messages (slug=message, one per line)
            </Label>
            <Textarea
              id="maint-messages"
              value={messages}
              onChange={(event) => setMessages(event.target.value)}
              placeholder="weather=Weather data is offline for maintenance."
            />
          </div>

          {error ? (
            <p className="text-xs text-[var(--color-danger)]">{error}</p>
          ) : null}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save maintenance settings"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current state</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-muted)]">Mode</span>
            <StatusBadge status={config.enabled ? "active" : "inactive"} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-muted)]">Title</span>
            <span className="max-w-[160px] truncate">{config.title}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-muted)]">Allowlisted paths</span>
            <span>{config.allowlistPaths?.length ?? 0}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-muted)]">Custom messages</span>
            <span>{Object.keys(config.endpointMessages ?? {}).length}</span>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
