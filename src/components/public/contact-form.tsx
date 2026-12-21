"use client";

import * as React from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CATEGORIES = [
  { value: "general", label: "General enquiry" },
  { value: "sales", label: "Pricing & plans" },
  { value: "support", label: "Technical support" },
  { value: "partnership", label: "Partnership" },
];

export function ContactForm() {
  const [state, setState] = React.useState({
    name: "",
    email: "",
    subject: "",
    category: "general",
    message: "",
  });
  const [status, setStatus] = React.useState<
    { kind: "idle" } | { kind: "loading" } | { kind: "ok"; message: string } | { kind: "error"; message: string }
  >({ kind: "idle" });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(state),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({
          kind: "error",
          message: payload.error ?? "We could not send your message. Please try again.",
        });
        return;
      }
      setStatus({
        kind: "ok",
        message:
          payload.message ??
          "Thanks — your message has been received. We will get back to you shortly.",
      });
      setState({ name: "", email: "", subject: "", category: "general", message: "" });
    } catch {
      setStatus({
        kind: "error",
        message: "We could not reach the server. Please try again.",
      });
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
            Name
          </span>
          <Input
            required
            name="name"
            value={state.name}
            onChange={(event) =>
              setState((prev) => ({ ...prev, name: event.target.value }))
            }
            placeholder="Your name"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
            Email
          </span>
          <Input
            required
            type="email"
            name="email"
            value={state.email}
            onChange={(event) =>
              setState((prev) => ({ ...prev, email: event.target.value }))
            }
            placeholder="you@company.com"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
            Subject
          </span>
          <Input
            required
            name="subject"
            value={state.subject}
            onChange={(event) =>
              setState((prev) => ({ ...prev, subject: event.target.value }))
            }
            placeholder="How can we help?"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
            Category
          </span>
          <select
            name="category"
            value={state.category}
            onChange={(event) =>
              setState((prev) => ({ ...prev, category: event.target.value }))
            }
            className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 text-sm text-[var(--color-foreground)] outline-none transition-colors focus:border-[var(--color-primary)]"
          >
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
          Message
        </span>
        <textarea
          required
          name="message"
          rows={5}
          value={state.message}
          onChange={(event) =>
            setState((prev) => ({ ...prev, message: event.target.value }))
          }
          placeholder="Tell us what you need — APIs, plans, integration questions…"
          className="w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 py-2.5 text-sm text-[var(--color-foreground)] outline-none transition-colors placeholder:text-[var(--color-subtle)] focus:border-[var(--color-primary)]"
        />
      </label>

      {status.kind === "ok" ? (
        <p className="rounded-lg border border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.08)] px-3 py-2 text-xs text-[var(--color-success)]">
          {status.message}
        </p>
      ) : null}
      {status.kind === "error" ? (
        <p className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {status.message}
        </p>
      ) : null}

      <Button type="submit" disabled={status.kind === "loading"} className="w-full sm:w-auto">
        {status.kind === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Send message
      </Button>
    </form>
  );
}
