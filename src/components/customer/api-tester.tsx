"use client";

import * as React from "react";
import { toast } from "sonner";
import { Play, Loader2, Copy, Download } from "lucide-react";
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

type SchemaField = {
  path: string;
  type: string;
  nullable?: boolean;
  occurrences?: number;
};

type TesterResult = {
  status: number;
  durationMs: number;
  body: string;
  contentType: string | null;
  contentKind: string;
  sizeBytes: number;
  schema: SchemaField[];
  sample: unknown;
  ok: boolean;
  errorCode?: string;
  creditsUsed?: number;
  creditsRemaining?: number;
  requestId?: string;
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
  const [view, setView] = React.useState<"body" | "schema" | "sample">("body");
  const [search, setSearch] = React.useState("");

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

      if (payload?.data) {
        const data = payload.data;
        setResult({
          status: data.status,
          durationMs: data.durationMs,
          body:
            typeof data.body === "string"
              ? data.body
              : JSON.stringify(data.body, null, 2),
          contentType: data.contentType ?? null,
          contentKind: data.contentKind ?? "unknown",
          sizeBytes: data.sizeBytes ?? 0,
          schema: Array.isArray(data.schema) ? data.schema : [],
          sample: data.sample ?? null,
          ok: Boolean(data.ok) && response.ok,
          errorCode: data.errorCode,
          creditsUsed: data.creditsUsed,
          creditsRemaining: data.creditsRemaining,
          requestId: data.requestId,
        });
        if (Boolean(data.ok) && response.ok) {
          toast.success(
            `Request completed — ${data.creditsUsed ?? 0} credit(s) used`,
          );
        } else {
          toast.error(`Upstream returned HTTP ${data.status}.`);
        }
        return;
      }

      throw new Error(payload?.error ?? "The request failed.");
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "The request could not be sent.";
      setResult({
        status: 0,
        durationMs: Date.now() - started,
        body: message,
        contentType: null,
        contentKind: "error",
        sizeBytes: 0,
        schema: [],
        sample: null,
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
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span
                className={
                  result.status >= 200 && result.status < 300
                    ? "rounded px-2 py-0.5 font-semibold text-[var(--color-success)]"
                    : "rounded px-2 py-0.5 font-semibold text-[var(--color-danger)]"
                }
              >
                HTTP {result.status}
              </span>
              <span className="text-[var(--color-subtle)]">{result.durationMs} ms</span>
              <span className="text-[var(--color-subtle)]">
                {result.contentType ?? "unknown content type"}
              </span>
              <span className="text-[var(--color-subtle)]">
                {result.sizeBytes.toLocaleString()} bytes
              </span>
              {result.creditsUsed !== undefined ? (
                <span className="text-[var(--color-subtle)]">
                  {result.creditsUsed} credit(s) used
                </span>
              ) : null}
              {result.requestId ? (
                <span className="font-mono text-[10px] text-[var(--color-subtle)]">
                  {result.requestId}
                </span>
              ) : null}
            </div>

            {result.errorCode ? (
              <p className="rounded-lg border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-[11px] text-[var(--color-danger)]">
                Gateway code: <span className="font-mono">{result.errorCode}</span>. The
                status and body below are the actual upstream response.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              {(["body", "schema", "sample"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setView(tab)}
                  className={
                    view === tab
                      ? "rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-[10.5px] font-medium capitalize text-white"
                      : "rounded-md border border-[var(--color-border-strong)] px-2.5 py-1 text-[10.5px] capitalize text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                  }
                >
                  {tab === "sample" ? "sanitised sample" : tab}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search response…"
                  className="h-7 w-40 text-[11px]"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(
                        view === "body"
                          ? result.body
                          : JSON.stringify(
                              view === "schema" ? result.schema : result.sample,
                              null,
                              2,
                            ),
                      )
                      .then(() => toast.success("Copied to clipboard."))
                      .catch(() => toast.error("Copy failed."))
                  }
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const text =
                      view === "body"
                        ? result.body
                        : JSON.stringify(
                            view === "schema" ? result.schema : result.sample,
                            null,
                            2,
                          );
                    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const anchor = document.createElement("a");
                    anchor.href = url;
                    anchor.download = `api-response-${result.requestId ?? "tester"}.txt`;
                    anchor.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-3 w-3" />
                  Download
                </Button>
              </div>
            </div>

            {view === "schema" ? (
              result.schema.length === 0 ? (
                <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 text-[11px] text-[var(--color-muted)]">
                  No structured fields were observed for this response.
                </p>
              ) : (
                <div className="max-h-80 overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)]">
                  <table className="w-full text-left text-[11px]">
                    <thead className="sticky top-0 bg-[var(--color-surface-3)] text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      <tr>
                        <th className="px-3 py-2">Field</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Seen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.schema
                        .filter((field) =>
                          !search.trim()
                            ? true
                            : field.path.toLowerCase().includes(search.toLowerCase()),
                        )
                        .map((field) => (
                          <tr key={field.path} className="border-t border-[var(--color-border)]">
                            <td className="px-3 py-1.5 font-mono">{field.path}</td>
                            <td className="px-3 py-1.5 text-[var(--color-muted)]">
                              {field.type}
                              {field.nullable ? " | null" : ""}
                            </td>
                            <td className="px-3 py-1.5 text-[var(--color-subtle)]">
                              {field.occurrences ?? "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
              <pre className="max-h-80 overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 font-mono text-[11px] leading-relaxed">
                {view === "body"
                  ? search.trim()
                    ? result.body
                        .split("\n")
                        .filter((line) =>
                          line.toLowerCase().includes(search.toLowerCase()),
                        )
                        .join("\n") || "No matching lines."
                    : result.body
                  : JSON.stringify(result.sample, null, 2)}
              </pre>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
