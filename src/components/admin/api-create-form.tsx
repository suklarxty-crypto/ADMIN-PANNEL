"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/shared";

const CATEGORIES = [
  "Utility",
  "Weather",
  "Developer",
  "Image",
  "Video Metadata",
  "Business Data",
  "Finance",
  "Education",
  "Other Authorized Integrations",
];

type Provider = { id: string; name: string };

export function ApiCreateForm() {
  const router = useRouter();
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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
    requestExample: "",
    responseExample: "",
    documentation: "",
  });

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

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) {
      setError("Give the API a name.");
      return;
    }
    if (form.description.trim().length < 5) {
      setError("Add a short description so customers know what it does.");
      return;
    }
    if (!/^https?:\/\//.test(form.baseUrl.trim())) {
      setError("The base URL must start with http:// or https://");
      return;
    }
    if (!form.endpoint.trim().startsWith("/")) {
      setError("The endpoint path must start with /");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/apis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          providerId: form.providerId || null,
          requiredParams: [],
          optionalParams: [],
          requiredHeaders: [],
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not create the API");
      toast.success("API created");
      router.push("/admin/apis");
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not create the API";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Identity</CardTitle>
            <CardDescription className="mt-1">
              How the endpoint appears in the catalog and at /api/v1/&lt;slug&gt;.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-1">
            <Label htmlFor="api-name">Name</Label>
            <Input
              id="api-name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Current Weather"
              required
            />
          </div>
          <div className="sm:col-span-1">
            <Label htmlFor="api-slug">Slug</Label>
            <Input
              id="api-slug"
              value={form.slug}
              onChange={(event) => update("slug", event.target.value)}
              placeholder="weather (auto from name if left empty)"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="api-description">Description</Label>
            <Textarea
              id="api-description"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              rows={3}
              placeholder="Live current conditions and a 7-day forecast for any coordinate."
              required
            />
          </div>
          <div>
            <Label htmlFor="api-category">Category</Label>
            <Select
              id="api-category"
              value={form.category}
              onChange={(event) =>
                update("category", event.target.value)
              }
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="api-visibility">Visibility</Label>
            <Select
              id="api-visibility"
              value={form.visibility}
              onChange={(event) => update("visibility", event.target.value)}
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Upstream</CardTitle>
            <CardDescription className="mt-1">
              Where the gateway forwards the request and how it authenticates.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="api-base-url">Base URL</Label>
            <Input
              id="api-base-url"
              value={form.baseUrl}
              onChange={(event) => update("baseUrl", event.target.value)}
              placeholder="https://api.open-meteo.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="api-endpoint">Endpoint path</Label>
            <Input
              id="api-endpoint"
              value={form.endpoint}
              onChange={(event) => update("endpoint", event.target.value)}
              placeholder="/v1/forecast"
              required
            />
          </div>
          <div>
            <Label htmlFor="api-method">HTTP method</Label>
            <Select
              id="api-method"
              value={form.httpMethod}
              onChange={(event) => update("httpMethod", event.target.value)}
            >
              {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="api-provider">Provider</Label>
            <Select
              id="api-provider"
              value={form.providerId}
              onChange={(event) => update("providerId", event.target.value)}
            >
              <option value="">No provider (unconfigured)</option>
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="api-auth-type">Upstream auth type</Label>
            <Input
              id="api-auth-type"
              value={form.authType}
              onChange={(event) => update("authType", event.target.value)}
              placeholder="api_key"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Billing and limits</CardTitle>
            <CardDescription className="mt-1">
              Credits charged per call and the quotas applied to each key.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="api-credit-cost">Credits per call</Label>
            <Input
              id="api-credit-cost"
              type="number"
              min={0}
              value={form.creditCost}
              onChange={(event) => update("creditCost", Number(event.target.value))}
            />
          </div>
          <div>
            <Label htmlFor="api-rate-limit">Requests / minute</Label>
            <Input
              id="api-rate-limit"
              type="number"
              min={1}
              value={form.rateLimitPerMinute}
              onChange={(event) =>
                update("rateLimitPerMinute", Number(event.target.value))
              }
            />
          </div>
          <div>
            <Label htmlFor="api-monthly-quota">Monthly quota</Label>
            <Input
              id="api-monthly-quota"
              type="number"
              min={0}
              value={form.monthlyQuota}
              onChange={(event) =>
                update("monthlyQuota", Number(event.target.value))
              }
            />
          </div>
          <div>
            <Label htmlFor="api-annual-quota">Annual quota</Label>
            <Input
              id="api-annual-quota"
              type="number"
              min={0}
              value={form.annualQuota}
              onChange={(event) =>
                update("annualQuota", Number(event.target.value))
              }
            />
          </div>
          <div>
            <Label htmlFor="api-status">Status</Label>
            <Select
              id="api-status"
              value={form.status}
              onChange={(event) => update("status", event.target.value)}
            >
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
              <option value="deprecated">Deprecated</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Documentation</CardTitle>
            <CardDescription className="mt-1">
              Shown to customers on the public and dashboard documentation pages.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="api-request-example">Request example</Label>
            <Textarea
              id="api-request-example"
              value={form.requestExample}
              onChange={(event) => update("requestExample", event.target.value)}
              rows={4}
              font-mono="true"
              className="font-mono text-[11px]"
              placeholder={'curl -H "Authorization: Bearer zcloud_live_..." \\\n  "https://api.zenith.cloud/api/v1/weather?lat=28.61&lon=77.21"'}
            />
          </div>
          <div>
            <Label htmlFor="api-response-example">Response example</Label>
            <Textarea
              id="api-response-example"
              value={form.responseExample}
              onChange={(event) => update("responseExample", event.target.value)}
              rows={4}
              className="font-mono text-[11px]"
              placeholder={'{\n  "data": { "temperature": 27.4 },\n  "meta": { "request_id": "…" }\n}'}
            />
          </div>
          <div>
            <Label htmlFor="api-documentation">Notes</Label>
            <Textarea
              id="api-documentation"
              value={form.documentation}
              onChange={(event) => update("documentation", event.target.value)}
              rows={4}
              placeholder="Any behaviour a customer should know about."
            />
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.06)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Creating…" : "Create API"}
        </Button>
        <Button type="button" variant="ghost" asChild>
          <Link href="/admin/apis">
            <ArrowLeft className="h-3.5 w-3.5" />
            Cancel
          </Link>
        </Button>
      </div>
    </form>
  );
}
