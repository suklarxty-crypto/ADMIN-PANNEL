"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, HardDrive, LifeBuoyIcon, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavGroup, NavItem } from "./nav-config";
import { navIcon } from "./nav-icons";

export function Sidebar({
  groups,
  brand = "ANSH AFT",
  footer,
}: {
  groups: NavGroup[];
  brand?: string;
  footer?: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const content = (
    <div
      className={cn(
        "flex h-full flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-[268px]",
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b border-[var(--color-border)] px-4">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] shadow-[0_8px_20px_-8px_rgba(59,130,246,0.9)]">
          <span className="text-xs font-bold text-white">AA</span>
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--color-foreground)]">
              {brand}
            </p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
              API Platform
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-subtle)]">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item);
                const Icon = navIcon(item.icon);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[rgba(59,130,246,0.12)] text-[var(--color-foreground)]"
                          : "text-[var(--color-muted)] hover:bg-white/[0.04] hover:text-[var(--color-foreground)]",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active"
                          className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-[var(--color-primary)]"
                        />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-[var(--color-primary)]"
                            : "text-[var(--color-subtle)] group-hover:text-[var(--color-foreground)]",
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {footer}

      <div className="border-t border-[var(--color-border)] p-3">
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="hidden w-full items-center justify-center gap-2 rounded-lg py-2 text-xs text-[var(--color-subtle)] transition-colors hover:bg-[var(--color-surface-3)] hover:text-[var(--color-foreground)] lg:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              Collapse
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen shrink-0 lg:block">
        {content}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden"
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-30 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] p-2 text-[var(--color-muted)] shadow-lg lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
    </>
  );
}

export function MobileCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close navigation"
      className="absolute right-3 top-3 rounded-md p-1 text-[var(--color-subtle)] hover:bg-[var(--color-surface-3)]"
    >
      <X className="h-4 w-4" />
    </button>
  );
}

export const SidebarIcons = {
  LifeBuoy: LifeBuoyIcon,
  HardDrive,
};
