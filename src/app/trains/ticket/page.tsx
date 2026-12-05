"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { TicketView } from "@/components/TicketView";
import { useBookings, useNowMin } from "@/lib/hooks";

function Ticket() {
  const sp = useSearchParams();
  const pnr = sp.get("pnr") ?? "";
  const isNew = sp.get("new") === "1";
  const bookings = useBookings();
  const now = useNowMin();
  if (!bookings || now === null) return <div className="h-96 animate-pulse rounded-2xl bg-white" />;
  const b = bookings.find((x) => x.pnr === pnr);
  if (!b)
    return (
      <div className="card p-10 text-center">
        <p className="font-semibold">No ticket with PNR {pnr} in this browser.</p>
        <Link href={`/trains/pnr-status?pnr=${pnr}`} className="btn-primary mt-4">
          Check PNR status
        </Link>
      </div>
    );
  return (
    <>
      {isNew && b.status === "BOOKED" && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800 ring-1 ring-emerald-200">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-600 text-white">
            <Icon name="check" />
          </span>
          <div>
            <p className="font-semibold">Booking successful!</p>
            <p className="text-sm">Your demo ticket is saved under My Trips. Check back here for status updates.</p>
          </div>
        </div>
      )}
      <TicketView booking={b} now={now} editable />
    </>
  );
}

export default function TicketPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <Ticket />
      </Suspense>
      <div className="mt-6 text-center">
        <Link href="/trains/bookings" className="text-sm font-semibold text-brand-700">
          View all trips →
        </Link>
      </div>
    </div>
  );
}
