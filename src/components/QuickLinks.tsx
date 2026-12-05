import Link from "next/link";
import { Icon } from "./Icon";

export const TOOLS = [
  { href: "/trains/live-status", label: "Live Running Status", icon: "live", desc: "Where is my train right now?" },
  { href: "/trains/pnr-status", label: "PNR Status", icon: "ticket", desc: "Booking & confirmation chances" },
  { href: "/trains/find", label: "Find a Train", icon: "train", desc: "Search by name or number" },
  { href: "/trains/seat-availability", label: "Seat Availability", icon: "seat", desc: "Check seats across dates" },
  { href: "/trains/tatkal", label: "Tatkal Assistant", icon: "bolt", desc: "Best odds, kit & practice mode" },
  { href: "/trains/class-guide", label: "Class Guide", icon: "seat", desc: "SL vs 3A vs 2A, explained" },
  { href: "/trains/station-status", label: "Station Status", icon: "station", desc: "Arrivals & departures" },
  { href: "/trains/platform-locator", label: "Platform Locator", icon: "platform", desc: "Which platform is my train on?" },
  { href: "/trains/coach-position", label: "Coach Position", icon: "coach", desc: "Find your coach on the platform" },
];

export function QuickLinks({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid gap-3 ${compact ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
      {TOOLS.map((t) => (
        <Link key={t.href} href={t.href} className="card group flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:ring-brand-300">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
            <Icon name={t.icon} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-5">{t.label}</span>
            {!compact && <span className="mt-0.5 block text-xs text-slate-500">{t.desc}</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}
