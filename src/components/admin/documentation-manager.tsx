"use client";

import * as React from "react";
import { toast } from "sonner";
import { BookOpen, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { SearchInput, CopyButton } from "@/components/shared";

type ApiRow = {
  id: string;
  name: string;
  slug: string;
  httpMethod: string;
  category: string;
  status: string;
  visibility: string;
  description: string;
  requestExample: string | null;
  responseExample: string | null;
  documentation: string | null;
};

export function DocumentationManager() {
  const [rows, setRows] = React.useState<ApiRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [drafts, setDrafts] = React.useState<
    Record<string, { requestExample: string; responseExample: string; documentation: string }>
  >({});
  const [saving, setSaving] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/apis", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load APIs");
      const data: ApiRow[] = payload.data ?? [];
      setRows(data);
      setDrafts(
        Object.fromEntries(
          data.map((row) => [
            row.id,
            {
              requestExample: row.requestExample ?? "",
              responseExample: row.responseExample ?? "",
              documentation: row.documentation ?? "",
            },
          ]),
        ),
      );
      setSelectedId((current) => current ?? data[0]?.id ?? null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load APIs",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  const visible = rows.filter((row) =>
    `${row.name} ${row.slug}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const draft = selectedId ? drafts[selectedId] : undefined;

  async function save() {
    if (!selectedId || !draft) return;
    setSaving(selectedId);
    try {
      const response = await fetch(`/api/admin/apis/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not save the documentation");
      toast.success("Documentation saved");
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Could not save the documentation",
      );
    } finally {
      setSaving(null);
    }
  }

  function updateDraft(field: "requestExample" | "responseExample" | "documentation", value: string) {
    if (!selectedId) return;
    setDrafts((current) => ({
      ...current,
      [selectedId]: { ...current[selectedId], [field]: value },
    }));
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <LoadingSkeleton rows={6} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.06)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Card>
          <CardContent className="p-4">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search endpoints…"
            />
            <div className="mt-3 max-h-[520px] space-y-1 overflow-y-auto">
              {visible.length === 0 ? (
                <EmptyState
                  title="No endpoints"
                  description="Create an API first."
                  icon={<BookOpen className="h-5 w-5" />}
                  className="border-none bg-transparent"
                />
              ) : (
                visible.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setSelectedId(row.id)}
                    className={
                      row.id === selectedId
                        ? "block w-full rounded-lg border border-[var(--color-primary)] bg-[rgba(59,130,246,0.1)] px-3 py-2 text-left"
                        : "block w-full rounded-lg border border-transparent px-3 py-2 text-left hover:bg-white/[0.04]"
                    }
                  >
                    <span className="block truncate text-xs font-medium">
                      {row.name}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[10px] text-[var(--color-subtle)]">
                      /api/v1/{row.slug}
                    </span>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            {selected && draft ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{selected.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                      {selected.httpMethod} /api/v1/{selected.slug}
                    </p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                  {selected.description}
                </p>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="doc-request">Request example</Label>
                    <CopyButton value={draft.requestExample} label="Copy" />
                  </div>
                  <Textarea
                    id="doc-request"
                    value={draft.requestExample}
                    onChange={(event) => updateDraft("requestExample", event.target.value)}
                    rows={5}
                    className="font-mono text-[11px]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="doc-response">Response example</Label>
                    <CopyButton value={draft.responseExample} label="Copy" />
                  </div>
                  <Textarea
                    id="doc-response"
                    value={draft.responseExample}
                    onChange={(event) => updateDraft("responseExample", event.target.value)}
                    rows={5}
                    className="font-mono text-[11px]"
                  />
                </div>

                <div>
                  <Label htmlFor="doc-notes">Notes</Label>
                  <Textarea
                    id="doc-notes"
                    value={draft.documentation}
                    onChange={(event) => updateDraft("documentation", event.target.value)}
                    rows={4}
                  />
                </div>

                <Button onClick={save} disabled={saving === selected.id}>
                  <Save className="h-3.5 w-3.5" />
                  {saving === selected.id ? "Saving…" : "Save documentation"}
                </Button>
              </>
            ) : (
              <EmptyState
                title="Select an endpoint"
                description="Pick an API on the left to edit its documentation."
                icon={<BookOpen className="h-5 w-5" />}
                className="border-none bg-transparent"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
