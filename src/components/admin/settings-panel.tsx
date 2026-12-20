"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type SettingEntry = { key: string; value: unknown };

const EDITABLE: {
  key: string;
  label: string;
  description: string;
  type: "text" | "number" | "textarea";
}[] = [
  {
    key: "platform.name",
    label: "Platform name",
    description: "Shown in the customer dashboard and email templates.",
    type: "text",
  },
  {
    key: "platform.supportEmail",
    label: "Support email",
    description: "Customers are pointed here for support requests.",
    type: "text",
  },
  {
    key: "billing.currency",
    label: "Billing currency",
    description: "ISO currency code used for orders and invoices.",
    type: "text",
  },
  {
    key: "credits.defaultGrant",
    label: "Default credits on signup",
    description: "Credits granted to every new customer account.",
    type: "number",
  },
  {
    key: "security.rateLimitPerMinute",
    label: "Default API rate limit",
    description: "Requests per minute for a freshly issued API key.",
    type: "number",
  },
  {
    key: "security.loginMaxAttempts",
    label: "Max login attempts",
    description: "Failed sign-ins before the identifier is temporarily blocked.",
    type: "number",
  },
  {
    key: "notifications.quotaWarningThreshold",
    label: "Quota warning threshold",
    description: "Percentage of quota used before the customer is warned.",
    type: "number",
  },
];

export function SettingsPanel() {
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      const next: Record<string, string> = {};
      for (const entry of payload.data as SettingEntry[]) {
        next[entry.key] =
          entry.value === null || entry.value === undefined
            ? ""
            : typeof entry.value === "object"
              ? JSON.stringify(entry.value)
              : String(entry.value);
      }
      setValues(next);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load settings.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function save(key: string, type: string) {
    setSavingKey(key);
    try {
      const raw = values[key] ?? "";
      const value = type === "number" ? Number(raw) : raw;
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Save failed");
      toast.success("Setting saved");
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not save the setting.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--color-muted)]">Loading settings…</p>;
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
      ) : null}
      {EDITABLE.map((setting) => (
        <Card key={setting.key}>
          <CardHeader>
            <div>
              <CardTitle>{setting.label}</CardTitle>
              <CardDescription className="mt-1">
                {setting.description}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor={setting.key}>{setting.key}</Label>
              {setting.type === "textarea" ? (
                <Textarea
                  id={setting.key}
                  value={values[setting.key] ?? ""}
                  onChange={(event) =>
                    setValues({ ...values, [setting.key]: event.target.value })
                  }
                />
              ) : (
                <Input
                  id={setting.key}
                  type={setting.type}
                  value={values[setting.key] ?? ""}
                  onChange={(event) =>
                    setValues({ ...values, [setting.key]: event.target.value })
                  }
                />
              )}
            </div>
            <Button
              onClick={() => save(setting.key, setting.type)}
              disabled={savingKey === setting.key}
            >
              {savingKey === setting.key ? "Saving…" : "Save"}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
