"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus, RefreshCw, Search, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/primitives";
import {
  ConfirmDialog,
  CopyButton,
  Pagination,
  SearchInput,
  TableEmptyState,
} from "@/components/shared";
import { LoadingSkeleton, EmptyState } from "@/components/ui/feedback";

export type FieldType =
  | "text"
  | "number"
  | "select"
  | "textarea"
  | "checkbox"
  | "password";

export type Field = {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  defaultValue?: string | number | boolean | null;
  colSpan?: 1 | 2;
};

export type Column = {
  key: string;
  label: string;
  render?: (row: Record<string, unknown>) => React.ReactNode;
  className?: string;
  headerClassName?: string;
};

export type RowAction = {
  label: string;
  onSelect: (row: Record<string, unknown>) => void | Promise<void>;
  destructive?: boolean;
};

export type ResourceManagerProps = {
  endpoint: string;
  columns: Column[];
  rowKey?: string;
  title: string;
  description?: string;
  searchPlaceholder?: string;
  searchParam?: string;
  filters?: {
    param: string;
    label: string;
    options: { label: string; value: string }[];
  }[];
  fields?: Field[];
  createLabel?: string;
  /** Extra fields appended when creating a record. */
  createValues?: Record<string, unknown>;
  /** Transform a row into form defaults when editing. */
  toForm?: (row: Record<string, unknown>) => Record<string, unknown>;
  actions?: (row: Record<string, unknown>) => RowAction[];
  bulkActions?: {
    label: string;
    action: string;
    value?: string | number;
    destructive?: boolean;
  }[];
  pageSize?: number;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Skip client-side search and rely on the server. */
  serverSide?: boolean;
  extraToolbar?: React.ReactNode;
};

export function ResourceManager(props: ResourceManagerProps) {
  const {
    endpoint,
    columns,
    rowKey = "id",
    title,
    description,
    searchPlaceholder = "Search…",
    searchParam = "q",
    filters = [],
    fields = [],
    createLabel = "Create",
    createValues = {},
    toForm,
    actions,
    bulkActions = [],
    pageSize = 15,
    canCreate = true,
    canEdit = true,
    canDelete = true,
    emptyTitle = "Nothing here yet",
    emptyDescription,
    serverSide = false,
    extraToolbar,
  } = props;

  const [rows, setRows] = React.useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [filterValues, setFilterValues] = React.useState<Record<string, string>>({});
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<string[]>([]);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Record<string, unknown> | null>(null);
  const [formValues, setFormValues] = React.useState<Record<string, unknown>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<Record<string, unknown> | null>(null);
  const [bulkTarget, setBulkTarget] = React.useState<{
    label: string;
    action: string;
    value?: string | number;
    destructive?: boolean;
  } | null>(null);

  const load = React.useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (!serverSide && search.trim()) params.set(searchParam, search.trim());
        for (const [key, value] of Object.entries(filterValues)) {
          if (value && value !== "all") params.set(key, value);
        }
        const query = params.toString();
        const response = await fetch(
          query ? `${endpoint}?${query}` : endpoint,
          { cache: "no-store" },
        );
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error ?? "Request failed");
        }
        setRows(Array.isArray(payload.data) ? payload.data : []);
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : "Could not load data.",
        );
      } finally {
        setLoading(false);
      }
    },
    [endpoint, filterValues, search, searchParam, serverSide],
  );

  React.useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterValues, serverSide]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (!serverSide) {
        setPage(1);
        void load({ silent: true });
      }
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filtered = React.useMemo(() => {
    if (serverSide) return rows;
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }, [rows, search, serverSide]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function openCreate() {
    setEditing(null);
    const defaults: Record<string, unknown> = {};
    for (const field of fields) {
      defaults[field.name] =
        field.defaultValue ?? (field.type === "checkbox" ? false : "");
    }
    setFormValues({ ...defaults, ...createValues });
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(row: Record<string, unknown>) {
    setEditing(row);
    const defaults: Record<string, unknown> = {};
    for (const field of fields) {
      defaults[field.name] =
        field.defaultValue ?? (field.type === "checkbox" ? false : "");
    }
    setFormValues({ ...defaults, ...(toForm ? toForm(row) : row) });
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    for (const field of fields) {
      if (field.required) {
        const value = formValues[field.name];
        if (
          value === undefined ||
          value === null ||
          String(value).trim() === ""
        ) {
          setFormError(`${field.label} is required.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const response = await fetch(
        editing ? `${endpoint}/${editing[rowKey]}` : endpoint,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formValues),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Save failed");
      }
      toast.success(editing ? "Changes saved" : `${title} created`);
      setDialogOpen(false);
      await load({ silent: true });
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not save the record.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const response = await fetch(`${endpoint}/${deleteTarget[rowKey]}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Delete failed");
      }
      toast.success(`${title} deleted`);
      setDeleteTarget(null);
      await load({ silent: true });
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not delete the record.",
      );
    }
  }

  async function handleBulk() {
    if (!bulkTarget) return;
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selected,
          action: bulkTarget.action,
          value: bulkTarget.value,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Bulk update failed");
      }
      toast.success(`${selected.length} record(s) updated`);
      setBulkTarget(null);
      setSelected([]);
      await load({ silent: true });
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Could not update the selected records.",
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
            placeholder={searchPlaceholder}
            className="w-full sm:w-72"
          />
          {filters.map((filter) => (
            <Select
              key={filter.param}
              value={filterValues[filter.param] ?? "all"}
              onChange={(event) =>
                setFilterValues((current) => ({
                  ...current,
                  [filter.param]: event.target.value,
                }))
              }
              aria-label={filter.label}
              className="h-9 w-auto min-w-[130px] text-xs"
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            aria-label="Refresh"
          >
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {extraToolbar}
          {canCreate && fields.length > 0 ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              {createLabel}
            </Button>
          ) : null}
        </div>
      </div>

      {selected.length > 0 && bulkActions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 py-2">
          <span className="text-xs text-[var(--color-muted)]">
            {selected.length} selected
          </span>
          {bulkActions.map((action) => (
            <Button
              key={action.action}
              variant={action.destructive ? "danger" : "outline"}
              size="sm"
              onClick={() => setBulkTarget({ ...action, label: action.label })}
            >
              {action.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      ) : null}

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
        ) : visible.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            className="border-none bg-transparent"
            action={
              canCreate && fields.length > 0 ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-3.5 w-3.5" />
                  {createLabel}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  {bulkActions.length > 0 ? (
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all rows"
                        checked={selected.length === visible.length}
                        onChange={(event) =>
                          setSelected(
                            event.target.checked
                              ? visible.map((row) => String(row[rowKey]))
                              : [],
                          )
                        }
                        className="h-4 w-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
                      />
                    </TableHead>
                  ) : null}
                  {columns.map((column) => (
                    <TableHead key={column.key} className={column.headerClassName}>
                      {column.label}
                    </TableHead>
                  ))}
                  {canEdit || canDelete || actions ? (
                    <TableHead className="w-28 text-right">Actions</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((row) => {
                  const rowActions = actions ? actions(row) : [];
                  return (
                  <TableRow key={String(row[rowKey])}>
                    {bulkActions.length > 0 ? (
                      <TableCell>
                        <input
                          type="checkbox"
                          aria-label={`Select ${String(row[rowKey])}`}
                          checked={selected.includes(String(row[rowKey]))}
                          onChange={(event) =>
                            setSelected((current) =>
                              event.target.checked
                                ? [...current, String(row[rowKey])]
                                : current.filter((id) => id !== String(row[rowKey])),
                            )
                          }
                          className="h-4 w-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
                        />
                      </TableCell>
                    ) : null}
                    {columns.map((column) => (
                      <TableCell key={column.key} className={column.className}>
                        {column.render
                          ? column.render(row)
                          : String(row[column.key] ?? "—")}
                      </TableCell>
                    ))}
                    {canEdit || canDelete || actions?.length ? (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canEdit && fields.length > 0 ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Edit"
                              onClick={() => openEdit(row)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          ) : null}
                          {rowActions.map((action) => (
                            <Button
                              key={action.label}
                              variant="ghost"
                              size="icon"
                              aria-label={action.label}
                              onClick={() => void action.onSelect(row)}
                            >
                              {action.label === "Copy" ? (
                                <CopyButton
                                  value={String(
                                    row.key ?? row.secret ?? row.name ?? "",
                                  )}
                                  label=""
                                />
                              ) : action.label === "Delete" ? (
                                <Trash2 className="h-3.5 w-3.5" />
                              ) : (
                                <span className="text-[11px]">
                                  {action.label.slice(0, 2)}
                                </span>
                              )}
                            </Button>
                          ))}
                          {canDelete ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Delete"
                              onClick={() => setDeleteTarget(row)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[var(--color-danger)]" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {!serverSide ? (
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={filtered.length}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${title}` : createLabel}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update this record and save your changes."
                : "Fill in the details to create a new record."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.name}
                  className={field.colSpan === 2 ? "sm:col-span-2" : undefined}
                >
                  <Label htmlFor={`field-${field.name}`}>{field.label}</Label>
                  {field.type === "textarea" ? (
                    <Textarea
                      id={`field-${field.name}`}
                      value={String(formValues[field.name] ?? "")}
                      onChange={(event) =>
                        setFormValues((current) => ({
                          ...current,
                          [field.name]: event.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                    />
                  ) : field.type === "select" ? (
                    <Select
                      id={`field-${field.name}`}
                      value={String(formValues[field.name] ?? "")}
                      onChange={(event) =>
                        setFormValues((current) => ({
                          ...current,
                          [field.name]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Select…</option>
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  ) : field.type === "checkbox" ? (
                    <div className="flex h-10 items-center gap-2">
                      <Switch
                        id={`field-${field.name}`}
                        checked={Boolean(formValues[field.name])}
                        onCheckedChange={(checked) =>
                          setFormValues((current) => ({
                            ...current,
                            [field.name]: checked,
                          }))
                        }
                      />
                      <span className="text-xs text-[var(--color-muted)]">
                        {field.help ?? "Enabled"}
                      </span>
                    </div>
                  ) : (
                    <Input
                      id={`field-${field.name}`}
                      type={field.type === "number" ? "number" : field.type === "password" ? "password" : "text"}
                      value={String(formValues[field.name] ?? "")}
                      onChange={(event) =>
                        setFormValues((current) => ({
                          ...current,
                          [field.name]:
                            field.type === "number"
                              ? event.target.value === ""
                                ? ""
                                : Number(event.target.value)
                              : event.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      required={field.required}
                    />
                  )}
                  {field.help && field.type !== "checkbox" ? (
                    <p className="mt-1 text-xs text-[var(--color-subtle)]">
                      {field.help}
                    </p>
                  ) : null}
                </div>
              ))}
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
                {saving ? "Saving…" : editing ? "Save changes" : createLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${title.toLowerCase()}?`}
        description="This permanently removes the record. Related rows may also be removed. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={Boolean(bulkTarget)}
        onOpenChange={(open) => !open && setBulkTarget(null)}
        title={bulkTarget?.label ?? "Update records"}
        description={`This applies "${bulkTarget?.label}" to ${selected.length} selected record(s).`}
        confirmLabel={bulkTarget?.label ?? "Apply"}
        destructive={bulkTarget?.destructive}
        onConfirm={handleBulk}
      />
    </div>
  );
}

export { TableEmptyState };
