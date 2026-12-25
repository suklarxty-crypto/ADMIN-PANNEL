"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  X,
} from "lucide-react";

import { Brand } from "@/components/logo";
import { GithubIcon } from "@/components/github-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { authClient } from "@/lib/auth-client";

const links = [
  { href: "/", label: "Home" },
  { href: "/lookup", label: "Vehicle lookup" },
  { href: "/about", label: "About" },
];

function initialFor(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || "U").trim();
  return source.charAt(0).toUpperCase() || "U";
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user ?? null;
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [accountError, setAccountError] = useState("");
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open && !accountOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, accountOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [accountOpen]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setAccountError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSigningOut(false);
        setAccountError(result.error.message || "Could not sign out. Please try again.");
        return;
      }
      setSigningOut(false);
      setAccountOpen(false);
      setOpen(false);
      router.replace("/auth/sign-in");
      router.refresh();
    } catch {
      setSigningOut(false);
      setAccountError("Could not sign out. Check your connection and try again.");
    }
  }

  return (
    <header className="site-header">
      <div className="container-wide header-inner">
        <Brand />

        <nav className="desktop-nav" aria-label="Primary navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-link"
              data-active={pathname === link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <ThemeToggle />
          <a
            className="icon-button"
            href="https://github.com/anshaftofficial/anshaftofficial"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="AFT on GitHub"
          >
            <GithubIcon size={18} />
          </a>
          <Link href="/lookup" className="btn btn-accent btn-sm header-cta">
            <Search size={15} />
            Check a vehicle
            <ArrowUpRight size={14} />
          </Link>

          <div className="header-account" ref={accountRef}>
            {isPending ? (
              <span className="account-skeleton" aria-hidden="true" />
            ) : !user ? (
              <Link
                href="/auth/sign-in?redirectTo=%2Flookup"
                className="btn btn-ghost btn-sm account-signin"
              >
                Sign in
              </Link>
            ) : (
              <div className="account-menu">
                <button
                  type="button"
                  className="account-trigger"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label={`Account menu for ${user.email}`}
                  onClick={() => {
                    setAccountError("");
                    setAccountOpen((value) => !value);
                  }}
                >
                  <span className="account-avatar">{initialFor(user.name, user.email)}</span>
                  <span className="account-email">{user.email}</span>
                  <ChevronDown size={14} />
                </button>

                {accountOpen ? (
                  <div className="account-popover" role="menu">
                    <div className="account-popover-head">
                      <strong>{user.name || "Account"}</strong>
                      <span>{user.email}</span>
                    </div>
                    <Link
                      href="/lookup"
                      className="account-item"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                    >
                      <Search size={14} />
                      Vehicle lookup
                    </Link>
                    <button
                      type="button"
                      className="account-item"
                      role="menuitem"
                      onClick={() => void signOut()}
                      disabled={signingOut}
                    >
                      {signingOut ? (
                        <LoaderCircle size={14} className="spin" />
                      ) : (
                        <LogOut size={14} />
                      )}
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                    {accountError ? (
                      <p className="account-error" role="alert">
                        {accountError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-button menu-button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="mobile-nav" id="mobile-navigation">
          <nav className="container-wide mobile-nav-inner" aria-label="Mobile navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                data-active={pathname === link.href}
                onClick={() => setOpen(false)}
              >
                {link.label}
                <ArrowUpRight size={15} />
              </Link>
            ))}
            <a
              className="nav-link"
              href="https://github.com/anshaftofficial/anshaftofficial"
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => setOpen(false)}
            >
              GitHub
              <ArrowUpRight size={15} />
            </a>

            {isPending ? (
              <span className="account-skeleton mobile-account-skeleton" aria-hidden="true" />
            ) : !user ? (
              <Link
                href="/auth/sign-in?redirectTo=%2Flookup"
                className="nav-link mobile-account-link"
                onClick={() => setOpen(false)}
              >
                Sign in
                <ArrowUpRight size={15} />
              </Link>
            ) : (
              <div className="mobile-account">
                <div className="mobile-account-user">
                  <span className="account-avatar">{initialFor(user.name, user.email)}</span>
                  <div>
                    <strong>{user.name || "Account"}</strong>
                    <span>{user.email}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void signOut()}
                  disabled={signingOut}
                >
                  {signingOut ? (
                    <LoaderCircle size={15} className="spin" />
                  ) : (
                    <LogOut size={15} />
                  )}
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
                {accountError ? (
                  <p className="account-error" role="alert">
                    {accountError}
                  </p>
                ) : null}
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
