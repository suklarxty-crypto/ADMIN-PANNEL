"use client";

import * as React from "react";
import { toast } from "sonner";
import { Bell, CheckCheck } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { relativeTime } from "@/lib/utils";

type NotificationRow = {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
};

const toneMap: Record<string, "primary" | "success" | "warning" | "danger" | "info"> = {
  info: "info",
  success: "success",
  warning: "warning",
  error: "danger",
};

export default function CustomerNotificationsPage() {
  const [rows, setRows] = React.useState<NotificationRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/customer/notifications", {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load notifications");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load notifications",
      );
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function markAll() {
    try {
      const response = await fetch("/api/customer/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload?.error ?? "Could not update notifications");
      }
      toast.success("All notifications marked as read");
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Could not update notifications",
      );
    }
  }

  async function markOne(id: string) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, read: true } : row)),
    );
    try {
      await fetch("/api/customer/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: true }),
      });
    } catch {
      toast.error("Could not mark the notification as read");
      await load();
    }
  }

  const unread = rows.filter((row) => !row.read).length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description={
          unread > 0
            ? `${unread} unread notification${unread === 1 ? "" : "s"}.`
            : "You are all caught up."
        }
        actions={
          <Button variant="outline" size="sm" onClick={markAll} disabled={unread === 0}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </Button>
        }
      />

      {error ? (
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={5} />
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Order updates and account alerts will show up here."
              icon={<Bell className="h-5 w-5" />}
              className="border-none bg-transparent"
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => markOne(row.id)}
                    className="flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <span
                      aria-hidden
                      className={
                        row.read
                          ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-subtle)]"
                          : "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-xs font-semibold">{row.title}</span>
                        <Badge variant={toneMap[row.type] ?? "default"}>
                          {row.type}
                        </Badge>
                      </span>
                      <span className="mt-1 block text-xs text-[var(--color-muted)]">
                        {row.body}
                      </span>
                      <span className="mt-1 block text-[11px] text-[var(--color-subtle)]">
                        {relativeTime(row.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
