"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

type Token = { text: string; className?: string };

/**
 * Minimal, dependency-free syntax highlighter for the JSON / bash / http
 * snippets used across the public documentation.
 */
function highlight(code: string, language: string): Token[] {
  const tokens: Token[] = [];

  const push = (text: string, className?: string) => {
    if (!text) return;
    const last = tokens[tokens.length - 1];
    if (last && last.className === className) last.text += text;
    else tokens.push({ text, className });
  };

  if (language === "bash" || language === "shell" || language === "http") {
    const pattern = /(curl|--request|--header|-H|Authorization: Bearer|"[^"]*"|'[^']*'|\b\d{2,}\b|\b[a-z_]+\b)/g;
    let index = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(code)) !== null) {
      push(code.slice(index, match.index));
      const value = match[0];
      if (value.startsWith("curl")) push(value, "text-[#7dd3fc]");
      else if (value.startsWith("-") || value.startsWith("--")) push(value, "text-[#c4b5fd]");
      else if (value.startsWith('"') || value.startsWith("'"))
        push(value, "text-[#86efac]");
      else if (/^\d+$/.test(value)) push(value, "text-[#fbbf24]");
      else push(value, "text-[var(--color-muted)]");
      index = match.index + value.length;
    }
    push(code.slice(index));
    return tokens;
  }

  // JSON-ish highlighting
  const pattern = /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|(\b-?\d+(?:\.\d+)?\b)|(\btrue\b|\bfalse\b|\bnull\b)/g;
  let index = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    push(code.slice(index, match.index));
    if (match[1]) push(match[1], "text-[#7dd3fc]");
    else if (match[2]) push(match[2], "text-[#86efac]");
    else if (match[3]) push(match[3], "text-[#fbbf24]");
    else push(match[4], "text-[#c4b5fd]");
    index = match.index + match[0].length;
  }
  push(code.slice(index));
  return tokens;
}

export function CodeBlock({
  code,
  language = "json",
  className,
  title,
}: {
  code: string;
  language?: string;
  className?: string;
  title?: string;
}) {
  const [copied, setCopied] = React.useState(false);
  const tokens = React.useMemo(() => highlight(code, language), [code, language]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[#08090d]",
        className,
      )}
    >
      {title ? (
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
            {title}
          </span>
        </div>
      ) : null}
      <button
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--color-muted)] opacity-0 transition-all duration-200 hover:text-[var(--color-foreground)] group-hover:opacity-100 focus-visible:opacity-100"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[11.5px] leading-relaxed">
        <code>
          {tokens.map((token, index) => (
            <span key={index} className={token.className}>
              {token.text}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
