"use client";

import Link from "next/link";
import { useState } from "react";
import { BERTH_NAMES } from "@/lib/coaches";
import { chartPrepared, departureAt, saveBooking, withCurrentStatus, type Booking } from "@/lib/bookings";
import { addDays, fmtDate, fmtDateLong, fmtDuration, fmtTime } from "@/lib/dates";
import { QUOTAS, cancellationCharge, formatINR } from "@/lib/fare";
import { notifyBookingsChanged } from "@/lib/hooks";
import { getStation } from "@/lib/stations";
import { CLASS_INFO } from "@/lib/trains";
import { Icon } from "./Icon";

function statusTone(s: string) {
  if (s.startsWith("CNF")) return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (s.startsWith("RAC")) return "bg-amber-50 text-amber-700 ring-amber-200";
  if (s === "CAN") return "bg-slate-100 text-slate-500 ring-slate-200";
  return "bg-orange-50 text-orange-700 ring-orange-200";
}

function prettyStatus(s: string) {
  if (s === "CAN") return "Cancelled";
  if (!s.startsWith("CNF")) return s;
  const [, coach, seat, berth] = s.split("/");
  return `CNF · ${coach} · ${seat} · ${BERTH_NAMES[berth] ?? berth}`;
}

export function refundFor(b: Booking, now: number) {
  const hours = (departureAt(b) - now) / 60;
  return b.passengers.reduce((sum, p) => {
    const fare = b.farePerPax.total;
    if (b.extras.flexCancel) return sum + fare;
    if (!p.bookingStatus.startsWith("CNF")) return sum + Math.max(0, fare - 60);
    if (b.quota === "TQ") return sum; // confirmed Tatkal tickets are non-refundable
    return sum + Math.max(0, fare - cancellationCharge(b.cls, fare, hours));
  }, 0);
}

export function TicketView({ booking, now, editable }: { booking: Booking; now: number; editable: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const b = withCurrentStatus(booking, now);
  const A = getStation(b.from)!;
  const B = getStation(b.to)!;
  const chart = chartPrepared(b, now);
  const departed = now > departureAt(b);
  const refund = refundFor(b, now);
  const canCancel = editable && b.status === "BOOKED" && !chart;

  function cancel() {
    saveBooking({ ...booking, status: "CANCELLED", refund, cancelledAt: (now - 330) * 60000 });
    notifyBookingsChanged();
    setConfirming(false);
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-brand-800 to-brand-600 px-5 py-4 text-white">
        <div>
          <p className="text-xs uppercase tracking-wide text-brand-100">PNR</p>
          <p className="font-mono text-2xl font-bold tracking-widest">{b.pnr}</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">
            {b.trainNumber} · {b.trainName}
          </p>
          <p className="text-brand-100">
            {CLASS_INFO[b.cls].name} · {QUOTAS.find((q) => q.code === b.quota)?.name} quota
          </p>
        </div>
      </div>

      {b.status === "CANCELLED" && (
        <div className="bg-slate-100 px-5 py-3 text-sm font-medium text-slate-700">
          Ticket cancelled. Refund of {formatINR(b.refund ?? 0)} goes back to your original payment method (demo).
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-5">
        <div>
          <p className="text-2xl font-bold">{fmtTime(b.depMin)}</p>
          <p className="text-sm font-medium">
            {A.name} ({A.code})
          </p>
          <p className="text-xs text-slate-500">{fmtDateLong(b.boardingDate)}</p>
        </div>
        <p className="text-center text-xs text-slate-500">
          {fmtDuration(b.arrMin - b.depMin)}
          <br />
          {b.km} km
        </p>
        <div className="text-right">
          <p className="text-2xl font-bold">{fmtTime(b.arrMin)}</p>
          <p className="text-sm font-medium">
            {B.name} ({B.code})
          </p>
          <p className="text-xs text-slate-500">{fmtDate(addDays(b.boardingDate, Math.floor(b.arrMin / 1440)))}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-3 text-xs">
        <span className={`chip ring-1 ${chart ? "bg-slate-800 text-white ring-slate-800" : "bg-white text-slate-600 ring-slate-200"}`}>
          {chart ? "Chart prepared" : "Chart not prepared"}
        </span>
        {departed && <span className="chip bg-slate-100 text-slate-600">Train departed</span>}
        {b.extras.flexCancel && <span className="chip bg-brand-50 text-brand-700">EasyGo Flex</span>}
        {b.demo && <span className="chip bg-sun-50 text-amber-800">Sample PNR (not booked here)</span>}
        <Link href={`/trains/live-status?train=${b.trainNumber}&start=${b.originDate}`} className="chip bg-white font-semibold text-brand-700 ring-1 ring-brand-200">
          <Icon name="live" className="h-3.5 w-3.5" /> Live status
        </Link>
        <Link href={`/trains/coach-position?train=${b.trainNumber}&station=${b.from}`} className="chip bg-white font-semibold text-brand-700 ring-1 ring-brand-200">
          <Icon name="coach" className="h-3.5 w-3.5" /> Coach position
        </Link>
      </div>

      <div className="overflow-x-auto border-t border-slate-100">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-2.5 font-medium">Traveller</th>
              <th className="px-3 py-2.5 font-medium">Booking status</th>
              <th className="px-5 py-2.5 font-medium">Current status</th>
            </tr>
          </thead>
          <tbody>
            {b.passengers.map((p, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-5 py-3">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-slate-500">
                    {p.age} yrs · {p.gender === "M" ? "Male" : p.gender === "F" ? "Female" : "Transgender"}
                  </span>
                </td>
                <td className="px-3 py-3 text-slate-600">{prettyStatus(p.bookingStatus)}</td>
                <td className="px-5 py-3">
                  <span className={`chip ring-1 ${statusTone(p.currentStatus)}`}>{prettyStatus(p.currentStatus)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4">
        <p className="text-sm">
          Total paid <span className="font-bold">{formatINR(b.total)}</span>
          <span className="text-slate-500"> · {formatINR(b.farePerPax.total)} per traveller</span>
        </p>
        {canCancel && !confirming && (
          <button className="btn border border-red-200 bg-white text-red-600 hover:bg-red-50" onClick={() => setConfirming(true)}>
            Cancel ticket
          </button>
        )}
        {editable && b.status === "BOOKED" && chart && !departed && <p className="text-xs text-slate-500">Chart prepared: cancellation is closed. File a TDR for refunds.</p>}
      </div>
      {confirming && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-red-100 bg-red-50 px-5 py-4 text-sm">
          <p className="text-red-800">
            Cancel all {b.passengers.length} traveller(s)? Estimated refund: <span className="font-bold">{formatINR(refund)}</span>
            {b.extras.flexCancel && " (full fare with EasyGo Flex)"}. This can&apos;t be undone.
          </p>
          <div className="flex gap-2">
            <button className="btn bg-white ring-1 ring-slate-200" onClick={() => setConfirming(false)}>
              Keep ticket
            </button>
            <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={cancel}>
              Yes, cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
