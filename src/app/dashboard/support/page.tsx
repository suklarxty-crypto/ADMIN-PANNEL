"use client";

import * as React from "react";
import { toast } from "sonner";
import { LifeBuoy, Plus, Send } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { relativeTime } from "@/lib/utils";

type Ticket = {
  id: string;
  subject: string;
  message: string;
  category: string;
  priority: string;
  status: string;
  reply: string | null;
  createdAt: string;
  lastReplyAt: string | null;
  messages?: TicketMessage[];
};

type TicketMessage = {
  id: string;
  body: string;
  authorRole: string;
  createdAt: string;
};

export default function CustomerSupportPage() {
  const [rows, setRows] = React.useState<Ticket[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [priority, setPriority] = React.useState("normal");
  const [category, setCategory] = React.useState("general");
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Ticket | null>(null);
  const [thread, setThread] = React.useState<TicketMessage[]>([]);
  const [threadLoading, setThreadLoading] = React.useState(false);
  const [replyBody, setReplyBody] = React.useState("");
  const [replying, setReplying] = React.useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/customer/support", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not load tickets");
      setRows(payload.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load tickets");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function openThread(ticket: Ticket) {
    setSelected(ticket);
    setReplyBody("");
    setThreadLoading(true);
    setThread([]);
    try {
      const response = await fetch(`/api/customer/support/${ticket.id}/reply`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not load the conversation");
      }
      setThread(payload.data?.messages ?? []);
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Could not load the conversation",
      );
    } finally {
      setThreadLoading(false);
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (subject.trim().length < 4 || message.trim().length < 10) {
      setFormError("Add a subject and a message of at least 10 characters.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const response = await fetch("/api/customer/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
          priority,
          category,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not create the ticket");
      toast.success("Support request submitted");
      setSubject("");
      setMessage("");
      setPriority("normal");
      setCategory("general");
      setOpen(false);
      await load();
    } catch (caught) {
      const text =
        caught instanceof Error ? caught.message : "Could not create the ticket";
      setFormError(text);
      toast.error(text);
    } finally {
      setSaving(false);
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    if (replyBody.trim().length < 2) {
      toast.error("Write a message before sending.");
      return;
    }
    setReplying(true);
    try {
      const response = await fetch(`/api/customer/support/${selected.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyBody.trim(), close: false }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not send the reply");
      setThread((current) => [...current, payload.data]);
      setReplyBody("");
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not send the reply",
      );
    } finally {
      setReplying(false);
    }
  }

  async function closeTicket() {
    if (!selected) return;
    setReplying(true);
    try {
      const response = await fetch(`/api/customer/support/${selected.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: replyBody.trim() || "Closing this request.",
          close: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "Could not close the request");
      toast.success("Request closed");
      setSelected(null);
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not close the request",
      );
    } finally {
      setReplying(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Support"
        description="Raise a request with the team. Replies appear here."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New request
          </Button>
        }
      />

      {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={4} />
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No support requests"
              description="Open a ticket and our team will reply here."
              icon={<LifeBuoy className="h-5 w-5" />}
              className="border-none bg-transparent"
              action={
                <Button size="sm" onClick={() => setOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  New request
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {rows.map((ticket) => (
                <li key={ticket.id}>
                  <button
                    type="button"
                    onClick={() => void openThread(ticket)}
                    className="flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{ticket.subject}</p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--color-muted)]">
                        {ticket.reply ?? ticket.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--color-subtle)]">
                        {relativeTime(ticket.createdAt)} · {ticket.category} ·{" "}
                        {ticket.priority} priority
                      </p>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New support request</DialogTitle>
            <DialogDescription>
              Describe the issue and we will respond by email and in this page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="space-y-4">
            <div>
              <Label htmlFor="ticket-subject">Subject</Label>
              <Input
                id="ticket-subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Rate limit not resetting"
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ticket-category">Category</Label>
                <Select
                  id="ticket-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="general">General</option>
                  <option value="billing">Billing</option>
                  <option value="technical">Technical</option>
                  <option value="account">Account</option>
                  <option value="abuse">Abuse report</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="ticket-priority">Priority</Label>
                <Select
                  id="ticket-priority"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="ticket-message">Message</Label>
              <Textarea
                id="ticket-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                placeholder="What happened, and what did you expect?"
                required
              />
            </div>
            {formError ? (
              <p className="text-xs text-[var(--color-danger)]">{formError}</p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Submitting…" : "Submit request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(value) => !value && setSelected(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selected?.subject}</DialogTitle>
            <DialogDescription>
              {selected ? relativeTime(selected.createdAt) : null} ·{" "}
              {selected?.category} · {selected?.priority} priority
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[50vh] space-y-3 overflow-y-auto text-xs">
            {threadLoading ? (
              <LoadingSkeleton rows={3} />
            ) : (
              <>
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                    Your message
                  </p>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[var(--color-muted)]">
                    {selected?.message}
                  </p>
                </div>
                {thread.map((item) => (
                  <div
                    key={item.id}
                    className={
                      item.authorRole === "customer"
                        ? "rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3"
                        : "rounded-lg border border-[var(--color-primary)]/30 bg-[rgba(59,130,246,0.06)] p-3"
                    }
                  >
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      {item.authorRole === "customer" ? "You" : "Support team"} ·{" "}
                      {relativeTime(item.createdAt)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[var(--color-muted)]">
                      {item.body}
                    </p>
                  </div>
                ))}
                {thread.length === 0 && selected?.reply ? (
                  <div className="rounded-lg border border-[var(--color-primary)]/30 bg-[rgba(59,130,246,0.06)] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      Team reply
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[var(--color-muted)]">
                      {selected.reply}
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </div>

          {selected?.status !== "closed" ? (
            <form onSubmit={sendReply} className="space-y-2">
              <Label htmlFor="ticket-reply">Reply</Label>
              <Textarea
                id="ticket-reply"
                value={replyBody}
                onChange={(event) => setReplyBody(event.target.value)}
                rows={3}
                placeholder="Add more details for the team."
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={closeTicket}
                  disabled={replying}
                >
                  Close request
                </Button>
                <Button type="submit" size="sm" disabled={replying}>
                  <Send className="h-3.5 w-3.5" />
                  {replying ? "Sending…" : "Send reply"}
                </Button>
              </div>
            </form>
          ) : null}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
