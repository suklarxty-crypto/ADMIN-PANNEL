"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  accent: string | null;
  sortOrder: number;
  status: string;
  apiCount: number;
};

export function CategoriesManager() {
  const [rows, setRows] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/categories", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load categories.");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || null,
          icon: icon.trim() || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not create the category.");
      }
      toast.success(`Category “${payload.data.name}” created.`);
      setName("");
      setSlug("");
      setDescription("");
      setIcon("");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not create the category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(row: Category) {
    try {
      const response = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          status: row.status === "active" ? "hidden" : "active",
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not update the category.");
      toast.success("Category updated.");
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not update the category.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.3fr]">
      <Card className="h-fit">
        <CardContent className="space-y-3 p-5">
          <p className="text-sm font-semibold">Add a category</p>
          <form onSubmit={create} className="space-y-3">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Category name (e.g. WEB SCRAPER)"
              required
              minLength={2}
              maxLength={80}
            />
            <Input
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="Slug (optional, e.g. web-scraper)"
              pattern="[a-z0-9-]*"
              maxLength={60}
            />
            <Input
              value={icon}
              onChange={(event) => setIcon(event.target.value)}
              placeholder="Icon key or emoji (optional)"
              maxLength={40}
            />
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short description (optional)"
              maxLength={300}
            />
            <Button type="submit" className="w-full" disabled={saving || name.trim().length < 2}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create category
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[var(--color-muted)]">
            {rows.length} categor{rows.length === 1 ? "y" : "ies"}
          </p>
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
            icon={<Tags className="h-5 w-5" />}
            title="No categories yet"
            description="Create your first category using the form."
          />
        ) : null}

        {rows.map((row) => (
          <Card key={row.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {row.name}{" "}
                  <span className="font-mono text-[10px] text-[var(--color-subtle)]">
                    /{row.slug}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
                  {row.description ?? "No description"} · {row.apiCount} API(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={
                    row.status === "active"
                      ? "rounded-full bg-[rgba(34,197,94,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-success)]"
                      : "rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-subtle)]"
                  }
                >
                  {row.status}
                </span>
                <Button size="sm" variant="outline" onClick={() => void toggle(row)}>
                  {row.status === "active" ? "Hide" : "Activate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
