"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/tools", label: "Tools" },
  { href: "/updates", label: "Job Updates" },
  { href: "/mock-tests", label: "Mock Tests" },
  { href: "/rates", label: "Services & Rates" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/95 shadow-sm backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" onClick={() => setOpen(false)}>
          <Logo name={name} />
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path.startsWith(n.href) ? "text-brand" : "text-ink/70 hover:text-brand"}>
              {n.label}
            </Link>
          ))}
          <Link href="/quick-print" className="btn btn-accent">
            Send for Print ↗
          </Link>
        </nav>
        <button className="btn btn-ghost lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? "✕" : "☰"}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-ink/10 px-4 py-3 font-semibold lg:hidden">
          {[{ href: "/quick-print", label: "📲 Send for Print" }, ...NAV].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 hover:bg-paper">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
