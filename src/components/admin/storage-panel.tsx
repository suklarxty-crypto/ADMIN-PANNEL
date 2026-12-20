"use client";

import * as React from "react";
import { toast } from "sonner";
import { Database, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { ConfirmDialog, StatCard } from "@/components/shared";
import { formatBytes, formatDateTime } from "@/lib/utils";

type StorageFile = {
  name: string;
  path: string;
  size: number;
  contentType: string;
  updatedAt: string;
  category: string;
};

export function StoragePanel() {
  const [files, setFiles] = React.useState<StorageFile[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [configured, setConfigured] = React.useState(true);
  const [totalSize, setTotalSize] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [path, setPath] = React.useState("uploads/");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/storage", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Failed to load");
      setConfigured(Boolean(payload.configured));
      setMessage(payload.message ?? null);
      setFiles(payload.data ?? []);
      setTotalSize(Number(payload.totalSize ?? 0));
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load storage.",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("file") as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      toast.error("Choose a file to upload.");
      return;
    }
    if (!path.trim()) {
      toast.error("Enter the destination path.");
      return;
    }

    setUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const base64 = btoa(
        String.fromCharCode(...new Uint8Array(buffer)),
      );
      const response = await fetch("/api/admin/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: `${path.trim().replace(/^\/+|\/+$/g, "")}/${file.name}`,
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          contentBase64: base64,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Upload failed");
      toast.success("File uploaded");
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not upload the file.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function removeSelected() {
    try {
      const response = await fetch("/api/admin/storage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths: selected }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Delete failed");
      toast.success(`${payload.data.deleted.length} file(s) deleted`);
      setSelected([]);
      setDeleteOpen(false);
      await load(true);
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not delete the files.",
      );
    }
  }

  const visible = files.filter((file) =>
    search.trim()
      ? file.path.toLowerCase().includes(search.trim().toLowerCase())
      : true,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Files stored"
          value={files.length}
          icon={<Database className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total size"
          value={formatBytes(totalSize)}
          icon={<Database className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label="Integration"
          value={configured ? "Connected" : "Not configured"}
          icon={<Database className="h-5 w-5" />}
          tone={configured ? "success" : "warning"}
          hint="Firebase Storage"
        />
      </div>

      {message ? (
        <div className="rounded-lg border border-[rgba(245,158,11,0.3)] bg-[rgba(245,158,11,0.08)] px-4 py-3 text-sm text-[var(--color-warning)]">
          {message}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Files</CardTitle>
              <CardDescription className="mt-1">
                Objects currently in the Firebase Storage bucket
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Refresh
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="flex flex-col gap-2 border-b border-[var(--color-border)] p-3 sm:flex-row">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search files…"
              />
              <Button
                variant="danger"
                size="sm"
                disabled={selected.length === 0}
                onClick={() => setDeleteOpen(true)}
              >
                Delete ({selected.length})
              </Button>
            </div>
            {error ? (
              <p className="px-4 py-3 text-sm text-[var(--color-danger)]">{error}</p>
            ) : loading ? (
              <div className="p-4">
                <LoadingSkeleton rows={5} />
              </div>
            ) : visible.length === 0 ? (
              <EmptyState
                title="No files"
                description="Uploaded objects will appear here."
                className="border-none bg-transparent"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>File</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((file) => (
                    <TableRow key={file.path}>
                      <TableCell>
                        <input
                          type="checkbox"
                          aria-label={`Select ${file.path}`}
                          checked={selected.includes(file.path)}
                          onChange={(event) =>
                            setSelected((current) =>
                              event.target.checked
                                ? [...current, file.path]
                                : current.filter((item) => item !== file.path),
                            )
                          }
                          className="h-4 w-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
                        />
                      </TableCell>
                      <TableCell>
                        <p className="text-xs">{file.name}</p>
                        <p className="font-mono text-[10px] text-[var(--color-subtle)]">
                          {file.path}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-muted)]">
                        {file.category}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {formatBytes(file.size)}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-subtle)]">
                        {formatDateTime(file.updatedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Upload a file</CardTitle>
            </div>
            <CardDescription className="mt-1">
              Maximum 10 MB per object
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={upload} className="space-y-3">
              <div>
                <Label htmlFor="storage-path">Destination path</Label>
                <Input
                  id="storage-path"
                  value={path}
                  onChange={(event) => setPath(event.target.value)}
                  placeholder="uploads/"
                />
              </div>
              <div>
                <Label htmlFor="storage-file">File</Label>
                <input
                  id="storage-file"
                  name="file"
                  type="file"
                  className="w-full text-xs text-[var(--color-muted)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-surface-3)] file:px-3 file:py-2 file:text-xs file:text-[var(--color-foreground)]"
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={uploading || !configured}
              >
                {uploading ? "Uploading…" : "Upload"}
              </Button>
              {!configured ? (
                <p className="text-xs text-[var(--color-warning)]">
                  Firebase Storage is not configured on this deployment.
                </p>
              ) : null}
            </form>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${selected.length} file(s)?`}
        description="The objects are removed from Firebase Storage. This cannot be undone."
        confirmLabel="Delete files"
        destructive
        onConfirm={removeSelected}
      />
    </div>
  );
}
