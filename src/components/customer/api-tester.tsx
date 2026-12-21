"use client";

import * as React from "react";
import { toast } from "sonner";
import { Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select } from "@/components/ui/input";

export type TesterApi = {
  id: string;
  name: string;
  slug: string;
  httpMethod: string;
  description: string;
  requiredParams: { name: string; type?: string; description?: string }[];
  optionalParams: { name: string; type?: string; description?: string }[];
};

type TesterResult = {
  status: number;
  durationMs: number;
  body: string;
  ok: boolean;
};

export function ApiTester({
  apis,
  keys,
}: {
  apis: TesterApi[];
  keys: { id: string; name: string; prefix: string }[];
}) {
  const [apiId, setApiId] = React.useState(apis[0]?.id ?? "");
  const [keyId, setKeyId] = React.useState(keys[0]?.id ?? "");
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [result, setResult] = React.useState<TesterResult | null>(null);
  const [running, setRunning] = React.useState(false);

  const selected = apis.find((api) => api.id === apiId) ?? null;

  React.useEffect(() => {
    if (!selected) return;
    const next: Record<string, string> = {};
    for (const param of [...selected.requiredParams, ...selected.optionalParams]) {
      next[param.name] = values[param.name] ?? "";
    }
    setValues(next);
    setResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiId]);

  const params = selected
    ? [...selected.requiredParams, ...selected.optionalParams]
    : [];

  const missing = selected
    ? selected.requiredParams.filter((param) => !(values[param.name] ?? "").trim())
    : [];

  async function run() {
    if (!selected) return;
    if (missing.length > 0) {
      toast.error(
        `Fill in the required parameter${missing.length === 1 ? "" : "s"}: ${missing
          .map((param) => param.name)
          .join(", ")}`,
      );
      return;
    }

    setRunning(true);
    setResult(null);
    const started = Date.now();
    try {
      const response = await fetch("/api/customer/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiId: selected.id,
          keyId,
          params: Object.fromEntries(
            Object.entries(values).filter(([, value]) => value.trim()),
          ),
        }),
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "The request failed.");
      }
      setResult({
        status: payload.data.status,
        durationMs: payload.data.durationMs,
        body:
          typeof payload.data.body === "string"
            ? payload.data.body
            : JSON.stringify(payload.data.body, null, 2),
        ok: true,
      });
      toast.success(
        `Request completed — ${payload.data.creditsUsed} credit(s) used`,
      );
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "The request could not be sent.";
      setResult({
        status: 0,
        durationMs: Date.now() - started,
        body: message,
        ok: false,
      });
      toast.error(message);
    } finally {
      setRunning(false);
    }
  }

  if (apis.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-[var(--color-muted)]">
          No endpoints have been published yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>API tester</CardTitle>
          <CardDescription className="mt-1">
            Send a live request through the gateway using your own key. Requests
            consume credits exactly like a production call.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tester-api">Endpoint</Label>
            <Select
              id="tester-api"
              value={apiId}
              onChange={(event) => setApiId(event.target.value)}
              className="mt-1"
            >
              {apis.map((api) => (
                <option key={api.id} value={api.id}>
                  {api.name} — /api/v1/{api.slug}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="tester-key">API key</Label>
            <Select
              id="tester-key"
              value={keyId}
              onChange={(event) => setKeyId(event.target.value)}
              className="mt-1"
              disabled={keys.length === 0}
            >
              {keys.length === 0 ? (
                <option value="">No active keys</option>
              ) : (
                keys.map((key) => (
                  <option key={key.id} value={key.id}>
                    {key.name} ({key.prefix}…)
                  </option>
                ))
              )}
            </Select>
          </div>
        </div>

        {selected ? (
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2">
            <p className="text-[11px] text-[var(--color-muted)]">
              {selected.description}
            </p>
          </div>
        ) : null}

        {params.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {params.map((param) => {
              const required = selected?.requiredParams.some(
                (item) => item.name === param.name,
              );
              return (
                <div key={param.name}>
                  <Label htmlFor={`tester-${param.name}`}>
                    {param.name}
                    {required ? (
                      <span className="ml-1 text-[var(--color-danger)]">*</span>
                    ) : (
                      <span className="ml-1 text-[var(--color-subtle)]">(optional)</span>
                    )}
                  </Label>
                  <Input
                    id={`tester-${param.name}`}
                    value={values[param.name] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [param.name]: event.target.value,
                      }))
                    }
                    placeholder={param.description ?? param.type ?? "value"}
                    className="mt-1"
                  />
                </div>
              );
            })}
          </div>
        ) : null}

        <Button onClick={run} disabled={running || keys.length === 0}>
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          {running ? "Sending…" : "Send request"}
        </Button>

        {keys.length === 0 ? (
          <p className="text-xs text-[var(--color-warning)]">
            You need an active API key before the tester can send requests.
          </p>
        ) : null}

        {result ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-[11px]">
              <span
                className={
                  result.ok
                    ? "rounded px-2 py-0.5 font-semibold text-[var(--color-success)]"
                    : "rounded px-2 py-0.5 font-semibold text-[var(--color-danger)]"
                }
              >
                HTTP {result.status}
              </span>
              <span className="text-[var(--color-subtle)]">
                {result.durationMs} ms
              </span>
            </div>
            <pre className="max-h-80 overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed">
              {result.body}
            </pre>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
