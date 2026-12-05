"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icon";

const NAV = [
  { href: "/", label: "Trains", icon: "train" },
  { href: "/trains/pnr-status", label: "PNR Status", icon: "ticket" },
  { href: "/trains/live-status", label: "Live Status", icon: "live" },
  { href: "/trains/tatkal", label: "Tatkal", icon: "bolt" },
  { href: "/trains/class-guide", label: "Class Guide", icon: "seat" },
  { href: "/trains/bookings", label: "My Trips", icon: "list" },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 16 12 4l8 12M8 12h8M6 20h12" />
        </svg>
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
        Easy<span className={light ? "text-sun" : "text-brand-600"}>Go</span>
      </span>
    </span>
  );
}

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/trains/search") : path.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="EasyGo home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                active(n.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-ink"
              }`}
            >
              <Icon name={n.icon} className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <button className="rounded-lg p-2 text-slate-600 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          <Icon name={open ? "x" : "list"} />
        </button>
      </div>
      {open && (
        <nav className="border-t border-slate-100 bg-white px-4 py-2 lg:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-2 py-3 text-sm font-medium text-slate-700">
              <Icon name={n.icon} className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
