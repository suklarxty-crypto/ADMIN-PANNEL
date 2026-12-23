"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  FileText,
  Gauge,
  Globe,
  HardDrive,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LifeBuoyIcon,
  ListOrdered,
  Mail,
  Menu,
  Network,
  Percent,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sliders,
  Tags,
  Terminal,
  UserCog,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  module?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, module: "dashboard" },
      { label: "Analytics", href: "/admin/analytics", icon: BarChart3, module: "analytics" },
    ],
  },
  {
    label: "API Management",
    items: [
      { label: "API Catalog", href: "/admin/apis", icon: Globe, module: "apis" },
      { label: "Categories", href: "/admin/categories", icon: Tags, module: "categories" },
      { label: "Pricing & Limits", href: "/admin/pricing", icon: Sliders, module: "pricing" },
      { label: "API Endpoints", href: "/admin/endpoints", icon: Terminal, module: "apis" },
      { label: "API Keys", href: "/admin/api-keys", icon: KeyRound, module: "api-keys" },
      { label: "Providers", href: "/admin/providers", icon: Building2, module: "providers" },
      { label: "Provider Secrets", href: "/admin/provider-secrets", icon: ShieldCheck, module: "providers" },
      { label: "Documentation", href: "/admin/documentation", icon: BookOpen, module: "documentation" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart, module: "orders" },
      { label: "Customers", href: "/admin/customers", icon: Users, module: "customers" },
      { label: "Subscriptions", href: "/admin/subscriptions", icon: Receipt, module: "subscriptions" },
      { label: "Plans", href: "/admin/plans", icon: ListOrdered, module: "pricing" },
      { label: "Coupons", href: "/admin/coupons", icon: Percent, module: "coupons" },
      { label: "Payments", href: "/admin/payments", icon: CreditCard, module: "payments" },
      { label: "Wallet Deposits", href: "/admin/deposits", icon: Wallet, module: "deposits" },
      { label: "Credits", href: "/admin/credits", icon: Gauge, module: "credits" },
    ],
  },
  {
    label: "Monitoring",
    items: [
      { label: "Request Logs", href: "/admin/logs", icon: Activity, module: "usage" },
      { label: "Error Logs", href: "/admin/error-logs", icon: AlertTriangle, module: "error-logs" },
      { label: "Usage Analytics", href: "/admin/usage", icon: BarChart3, module: "usage" },
      { label: "Security Center", href: "/admin/security", icon: ShieldCheck, module: "security" },
      { label: "IP Allowlist", href: "/admin/ip-allowlist", icon: Network, module: "ip-allowlist" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: FileText, module: "audit-logs" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Admin Accounts", href: "/admin/admins", icon: UserCog, module: "admins" },
      { label: "Firebase Storage", href: "/admin/storage", icon: Database, module: "storage" },
      { label: "Email Center", href: "/admin/emails", icon: Mail, module: "emails" },
      { label: "Notifications", href: "/admin/notifications", icon: Bell, module: "notifications" },
      { label: "Maintenance", href: "/admin/maintenance", icon: Sliders, module: "maintenance" },
      { label: "Settings", href: "/admin/settings", icon: Settings, module: "settings" },
    ],
  },
];

export const CUSTOMER_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, exact: true },
      { label: "My APIs", href: "/dashboard/apis", icon: Globe },
      { label: "Marketplace", href: "/dashboard/marketplace", icon: ShoppingCart },
      { label: "Wallet", href: "/dashboard/wallet", icon: Wallet },
      { label: "API Keys", href: "/dashboard/api-keys", icon: KeyRound },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Usage", href: "/dashboard/usage", icon: Activity },
      { label: "Credits", href: "/dashboard/credits", icon: Gauge },
      { label: "Orders", href: "/dashboard/orders", icon: ShoppingCart },
      { label: "Subscriptions", href: "/dashboard/subscriptions", icon: Receipt },
      { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Documentation", href: "/dashboard/documentation", icon: BookOpen },
      { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
      { label: "Profile", href: "/dashboard/profile", icon: Users },
      { label: "Security", href: "/dashboard/security", icon: ShieldCheck },
    ],
  },
];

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
                const Icon = item.icon;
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
