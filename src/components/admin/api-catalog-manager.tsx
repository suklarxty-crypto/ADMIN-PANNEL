"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import {
  ActionMenu,
  CopyButton,
  FilterDropdown,
  PageHeader,
  SearchInput,
} from "@/components/shared";
import { Button as ActionButton } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { formatNumber, relativeTime } from "@/lib/utils";

type ApiRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  httpMethod: string;
  endpoint: string;
  baseUrl: string;
  creditCost: number;
  rateLimitPerMinute: number;
  monthlyQuota: number;
  status: string;
  visibility: string;
  maintenanceMode: boolean;
  providerId: string | null;
  updatedAt: string;
};

const CATEGORY_OPTIONS = [
  "Utility",
  "Weather",
  "Developer",
  "Image",
  "Video Metadata",
  "Business Data",
  "Finance",
  "Education",
  "Other Authorized Integrations",
].map((value) => ({ label: value, value }));

const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Disabled", value: "disabled" },
  { label: "Deprecated", value: "deprecated" },
];

export function ApiCatalogManager() {
  const router = useRouter();
  const [rows, setRows] = React.useState<ApiRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [providers, setProviders] = React.useState<
    { id: string; name: string }[]
  >([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ApiRow | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [testing, setTesting] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    slug: "",
    description: "",
    category: "Utility",
    baseUrl: "",
    endpoint: "/",
    httpMethod: "GET",
    authType: "api_key",
    providerId: "",
    creditCost: 1,
    rateLimitPerMinute: 60,
    monthlyQuota: 10000,
    annualQuota: 120000,
    status: "active",
    visibility: "public",
    maintenanceMode: false,
    maintenanceMessage: "",
    requestExample: "",
    responseExample: "",
    documentation: "",
  });

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (category !== "all") params.set("category", category);
      if (status !== "all") params.set("status", status);
      const response = await fetch(`/api/admin/apis?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, status]);

  React.useEffect(() => {
    const timer = setTimeout(() => void load(true), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  React.useEffect(() => {
    void fetch("/api/admin/providers", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload) =>
        setProviders(
          (payload.data ?? []).map((provider: { id: string; name: string }) => ({
            id: provider.id,
            name: provider.name,
          })),
        ),
      )
      .catch(() => setProviders([]));
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      description: "",
      category: "Utility",
      baseUrl: "",
      endpoint: "/",
      httpMethod: "GET",
      authType: "api_key",
      providerId: "",
      creditCost: 1,
      rateLimitPerMinute: 60,
      monthlyQuota: 10000,
      annualQuota: 120000,
      status: "active",
      visibility: "public",
      maintenanceMode: false,
      maintenanceMessage: "",
      requestExample: "",
      responseExample: "",
      documentation: "",
    });
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(row: ApiRow) {
    setEditing(row);
    setForm({
      name: row.name,
      slug: row.slug,
      description: "",
      category: row.category,
      baseUrl: row.baseUrl,
      endpoint: row.endpoint,
      httpMethod: row.httpMethod,
      authType: "api_key",
      providerId: row.providerId ?? "",
      creditCost: row.creditCost,
      rateLimitPerMinute: row.rateLimitPerMinute,
      monthlyQuota: row.monthlyQuota,
      annualQuota: 0,
      status: row.status,
      visibility: row.visibility,
      maintenanceMode: row.maintenanceMode,
      maintenanceMessage: "",
      requestExample: "",
      responseExample: "",
      documentation: "",
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.baseUrl.trim() || !form.endpoint.trim()) {
      setFormError("Name, base URL and endpoint are required.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(
        editing ? `/api/admin/apis/${editing.id}` : "/api/admin/apis",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            providerId: form.providerId || null,
            description:
              form.description ||
              (editing ? undefined : "ANSH AFT API PANNEL endpoint."),
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Save failed");
      toast.success(editing ? "API updated" : "API created");
      setDialogOpen(false);
      await load(true);
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not save the API.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(row: ApiRow) {
    const next = row.status === "active" ? "disabled" : "active";
    try {
      const response = await fetch(`/api/admin/apis/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Update failed");
      toast.success(`API ${next === "active" ? "enabled" : "disabled"}`);
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not update the API.",
      );
    }
  }

  async function duplicate(row: ApiRow) {
    try {
      const response = await fetch(`/api/admin/apis/${row.id}/duplicate`, {
        method: "POST",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Duplicate failed");
      toast.success("API duplicated");
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not duplicate the API.",
      );
    }
  }

  async function test(row: ApiRow) {
    setTesting(row.id);
    try {
      const response = await fetch(`/api/admin/apis/${row.id}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: {} }),
      });
      const payload = await response.json();
      if (!response.ok) {
        toast.error(payload?.error ?? "The endpoint did not respond.");
        return;
      }
      toast.success(`Endpoint responded in ${payload.durationMs} ms`);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "The test request failed.",
      );
    } finally {
      setTesting(null);
    }
  }

  async function remove(row: ApiRow) {
    try {
      const response = await fetch(`/api/admin/apis/${row.id}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Delete failed");
      toast.success("API deleted");
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not delete the API.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search APIs…"
            className="w-full sm:w-72"
          />
          <FilterDropdown
            label="Category"
            value={category}
            options={[{ label: "All categories", value: "all" }, ...CATEGORY_OPTIONS]}
            onChange={setCategory}
          />
          <FilterDropdown
            label="Status"
            value={status}
            options={[{ label: "All statuses", value: "all" }, ...STATUS_OPTIONS]}
            onChange={setStatus}
          />
        </div>
        <Button onClick={openCreate}>Create API</Button>
      </div>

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
            title="No APIs match"
            description="Create your first gateway endpoint or adjust the filters."
            className="border-none bg-transparent"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>API</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Rate limit</TableHead>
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
                      {row.slug}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-[var(--color-muted)]">
                    {row.category}
                  </TableCell>
                  <TableCell className="font-mono text-[11px]">
                    {row.httpMethod} /api/v1/{row.slug}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {row.creditCost}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {formatNumber(row.rateLimitPerMinute)}/min
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={row.status} />
                      {row.maintenanceMode ? (
                        <StatusBadge status="maintenance" />
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ActionButton
                        variant="ghost"
                        size="sm"
                        onClick={() => void test(row)}
                        disabled={testing === row.id}
                      >
                        {testing === row.id ? "Testing…" : "Test"}
                      </ActionButton>
                      <ActionButton
                        variant="ghost"
                        size="sm"
                        onClick={() => void toggleStatus(row)}
                      >
                        {row.status === "active" ? "Disable" : "Enable"}
                      </ActionButton>
                      <ActionMenu
                        items={[
                          {
                            label: "Edit",
                            onSelect: () => openEdit(row),
                          },
                          {
                            label: "Duplicate",
                            onSelect: () => duplicate(row),
                          },
                          {
                            label: "Copy route",
                            onSelect: async () => {
                              await navigator.clipboard.writeText(
                                `/api/v1/${row.slug}`,
                              );
                              toast.success("Route copied");
                            },
                          },
                          {
                            label: "Delete",
                            destructive: true,
                            onSelect: () => remove(row),
                          },
                        ]}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit API" : "Create API"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the endpoint configuration."
                : "Define a new gateway endpoint."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="api-name">Name</Label>
                <Input
                  id="api-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label htmlFor="api-slug">Slug</Label>
                <Input
                  id="api-slug"
                  value={form.slug}
                  onChange={(event) =>
                    setForm({ ...form, slug: event.target.value })
                  }
                  placeholder="auto-generated from name"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="api-description">Description</Label>
                <Textarea
                  id="api-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="api-category">Category</Label>
                <Select
                  id="api-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="api-provider">Provider</Label>
                <Select
                  id="api-provider"
                  value={form.providerId}
                  onChange={(event) =>
                    setForm({ ...form, providerId: event.target.value })
                  }
                >
                  <option value="">No provider</option>
                  {providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="api-baseurl">Base URL</Label>
                <Input
                  id="api-baseurl"
                  value={form.baseUrl}
                  onChange={(event) =>
                    setForm({ ...form, baseUrl: event.target.value })
                  }
                  placeholder="https://api.provider.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="api-endpoint">Endpoint path</Label>
                <Input
                  id="api-endpoint"
                  value={form.endpoint}
                  onChange={(event) =>
                    setForm({ ...form, endpoint: event.target.value })
                  }
                  placeholder="/v1/current"
                  required
                />
              </div>
              <div>
                <Label htmlFor="api-method">HTTP method</Label>
                <Select
                  id="api-method"
                  value={form.httpMethod}
                  onChange={(event) =>
                    setForm({ ...form, httpMethod: event.target.value })
                  }
                >
                  {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="api-authtype">Authentication type</Label>
                <Select
                  id="api-authtype"
                  value={form.authType}
                  onChange={(event) =>
                    setForm({ ...form, authType: event.target.value })
                  }
                >
                  {["api_key", "bearer", "oauth2", "none"].map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="api-credits">Credit cost</Label>
                <Input
                  id="api-credits"
                  type="number"
                  min={0}
                  value={form.creditCost}
                  onChange={(event) =>
                    setForm({ ...form, creditCost: Number(event.target.value) })
                  }
                />
              </div>
              <div>
                <Label htmlFor="api-ratelimit">Rate limit (per minute)</Label>
                <Input
                  id="api-ratelimit"
                  type="number"
                  min={1}
                  value={form.rateLimitPerMinute}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      rateLimitPerMinute: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="api-quota">Monthly quota</Label>
                <Input
                  id="api-quota"
                  type="number"
                  min={0}
                  value={form.monthlyQuota}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      monthlyQuota: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="api-status">Status</Label>
                <Select
                  id="api-status"
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="api-visibility">Visibility</Label>
                <Select
                  id="api-visibility"
                  value={form.visibility}
                  onChange={(event) =>
                    setForm({ ...form, visibility: event.target.value })
                  }
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="api-maintenance">Maintenance message</Label>
                <Input
                  id="api-maintenance"
                  value={form.maintenanceMessage}
                  onChange={(event) =>
                    setForm({ ...form, maintenanceMessage: event.target.value })
                  }
                  placeholder="Shown to customers while the endpoint is in maintenance"
                />
              </div>
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[var(--color-danger)]"
              >
                {formError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create API"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { relativeTime, CopyButton, PageHeader };
