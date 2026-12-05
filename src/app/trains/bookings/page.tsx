"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { departureAt } from "@/lib/bookings";
import { fmtDate, fmtTime } from "@/lib/dates";
import { formatINR } from "@/lib/fare";
import { useBookings, useNowMin } from "@/lib/hooks";
import { getStation } from "@/lib/stations";

type Tab = "upcoming" | "past" | "cancelled";

export default function BookingsPage() {
  const bookings = useBookings();
  const now = useNowMin();
  const [tab, setTab] = useState<Tab>("upcoming");

  const groups: Record<Tab, NonNullable<typeof bookings>> = { upcoming: [], past: [], cancelled: [] };
  if (bookings && now !== null) {
    for (const b of bookings) {
      if (b.status === "CANCELLED") groups.cancelled.push(b);
      else if (departureAt(b) >= now) groups.upcoming.push(b);
      else groups.past.push(b);
    }
  }
  const list = groups[tab];

  return (
    <>
      <PageHero title="My Trips" subtitle="Tickets you book on EasyGo are saved in this browser." />
      <PageBody>
        <div className="card p-2">
          <div className="flex gap-1">
            {(["upcoming", "past", "cancelled"] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold capitalize ${tab === t ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                {t} {bookings && <span className="opacity-70">({groups[t].length})</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {!bookings && <div className="h-28 animate-pulse rounded-2xl bg-white" />}
          {bookings && list.length === 0 && (
            <div className="card p-10 text-center">
              <Icon name="ticket" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-semibold">No {tab} trips</p>
              <Link href="/" className="btn-primary mt-4">
                Book a train
              </Link>
            </div>
          )}
          {list.map((b) => (
            <Link key={b.pnr} href={`/trains/ticket?pnr=${b.pnr}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:ring-brand-300">
              <div>
                <p className="font-semibold">
                  {getStation(b.from)?.city} → {getStation(b.to)?.city}
                </p>
                <p className="text-sm text-slate-500">
                  {b.trainNumber} {b.trainName} · {b.cls}
                </p>
              </div>
              <div className="text-sm">
                <p className="font-medium">
                  {fmtDate(b.boardingDate)} · {fmtTime(b.depMin)}
                </p>
                <p className="text-slate-500">
                  PNR {b.pnr} · {b.passengers.length} traveller{b.passengers.length > 1 ? "s" : ""}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold">{formatINR(b.total)}</p>
                {b.status === "CANCELLED" && <p className="text-emerald-700">Refund {formatINR(b.refund ?? 0)}</p>}
              </div>
            </Link>
          ))}
        </div>

        <section id="refunds" className="card mt-10 scroll-mt-24 p-6">
          <h2 className="text-lg font-bold">Cancellation &amp; refunds</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2">When you cancel (confirmed ticket)</th>
                  <th className="py-2">Charge per traveller</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5">More than 48 hours before departure</td>
                  <td>Flat fee: ₹240 (1A/EC), ₹200 (2A), ₹180 (3A/3E/CC), ₹120 (SL), ₹60 (2S)</td>
                </tr>
                <tr>
                  <td className="py-2.5">48 to 12 hours before</td>
                  <td>25% of fare (at least the flat fee)</td>
                </tr>
                <tr>
                  <td className="py-2.5">12 to 4 hours before</td>
                  <td>50% of fare (at least the flat fee)</td>
                </tr>
                <tr>
                  <td className="py-2.5">After chart preparation</td>
                  <td>No refund; file a TDR</td>
                </tr>
                <tr>
                  <td className="py-2.5">Waitlisted / RAC tickets</td>
                  <td>₹60 clerkage per traveller</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-slate-600">With EasyGo Flex, the full fare comes back whenever you cancel before chart preparation.</p>
        </section>
      </PageBody>
    </>
  );
}
