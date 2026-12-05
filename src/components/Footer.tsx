import Link from "next/link";
import { Logo } from "./Header";

const COLS = [
  {
    title: "Train tools",
    links: [
      ["PNR Status", "/trains/pnr-status"],
      ["Live Running Status", "/trains/live-status"],
      ["Seat Availability", "/trains/seat-availability"],
      ["Find a Train", "/trains/find"],
    ],
  },
  {
    title: "At the station",
    links: [
      ["Station Status", "/trains/station-status"],
      ["Platform Locator", "/trains/platform-locator"],
      ["Coach Position", "/trains/coach-position"],
      ["Tatkal Assistant", "/trains/tatkal"],
      ["Class Guide", "/trains/class-guide"],
    ],
  },
  {
    title: "Your trips",
    links: [
      ["My Trips", "/trains/bookings"],
      ["Cancellation & refunds", "/trains/bookings#refunds"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Search trains, check seats and follow your journey in one place.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-semibold text-white">{c.title}</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs leading-5 text-slate-500">
          EasyGo is a study project. Trains, timetables, fares, availability and live positions are simulated, and no real
          tickets are issued or payments taken.
        </p>
      </div>
    </footer>
  );
}
