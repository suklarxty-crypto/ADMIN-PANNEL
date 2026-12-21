"use client";

import * as React from "react";
import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";

export type FaqItem = { question: string; answer: string };

export function FaqAccordion({
  items,
  defaultOpen = 0,
}: {
  items: FaqItem[];
  defaultOpen?: number;
}) {
  return (
    <Accordion.Root
      type="single"
      collapsible
      defaultValue={items[defaultOpen] ? `item-${defaultOpen}` : undefined}
      className="space-y-3"
    >
      {items.map((item, index) => (
        <Accordion.Item
          key={item.question}
          value={`item-${index}`}
          className="group overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors data-[state=open]:border-[var(--color-primary)]/50"
        >
          <Accordion.Header>
            <Accordion.Trigger className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium transition-colors hover:text-[var(--color-primary)]">
              {item.question}
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-subtle)] transition-transform duration-300 group-data-[state=open]:rotate-180" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="overflow-hidden text-xs leading-relaxed text-[var(--color-muted)] data-[state=closed]:animate-none">
            <div className="px-5 pb-5">{item.answer}</div>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
