"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";

import { Brand } from "@/components/logo";
import { GithubIcon } from "@/components/github-icon";

const links = [
  { href: "/", label: "Home" },
  { href: "/lookup", label: "Vehicle lookup" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
          </nav>
        </div>
      ) : null}
    </header>
  );
}
