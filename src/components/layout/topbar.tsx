"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function Topbar({
  userName,
  userEmail,
  isAdmin,
  unreadCount = 0,
  actions,
}: {
  userName: string;
  userEmail: string;
  isAdmin?: boolean;
  unreadCount?: number;
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-background)]/85 px-4 backdrop-blur-xl sm:px-6">
      <div className="ml-12 lg:ml-0" />

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && query.trim()) {
              router.push(`/admin/apis?q=${encodeURIComponent(query.trim())}`);
            }
          }}
          placeholder="Search APIs, customers, orders…"
          aria-label="Global search"
          className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] pl-9 pr-3 text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-subtle)] focus:border-[var(--color-primary)] focus:outline-none"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        {actions}

        <Link
          href={isAdmin ? "/admin/notifications" : "/dashboard/notifications"}
          className="relative rounded-lg p-2 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-surface-3)] hover:text-[var(--color-foreground)]"
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-danger)] px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--color-surface-3)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] text-xs font-bold text-white">
                {userName?.slice(0, 1).toUpperCase() ?? "U"}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block max-w-[140px] truncate text-xs font-semibold text-[var(--color-foreground)]">
                  {userName}
                </span>
                <span className="block max-w-[140px] truncate text-[10px] text-[var(--color-subtle)]">
                  {userEmail}
                </span>
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-[var(--color-subtle)] sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Account</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href={isAdmin ? "/admin/settings" : "/dashboard/profile"}>
                <User className="h-3.5 w-3.5" />
                Profile & settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={isAdmin ? "/admin/security" : "/dashboard/security"}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Security
              </Link>
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem asChild>
                <Link href="/admin/settings">
                  <Settings className="h-3.5 w-3.5" />
                  Platform settings
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={handleSignOut}>
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export function TopbarSlot({ children }: { children: React.ReactNode }) {
  return <div className={cn("flex items-center gap-2")}>{children}</div>;
}

export { Menu };
