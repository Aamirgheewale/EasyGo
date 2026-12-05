"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { TicketView } from "@/components/TicketView";
import { demoBooking } from "@/lib/bookings";
import { useBookings, useNowMin } from "@/lib/hooks";

function PnrForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const pnr = sp.get("pnr") ?? "";
  const [value, setValue] = useState(pnr);
  const bookings = useBookings();
  const now = useNowMin();
  const valid = /^\d{10}$/.test(pnr);
  const own = bookings?.find((b) => b.pnr === pnr);
  const booking = valid ? (own ?? demoBooking(pnr)) : null;

  return (
    <>
      <form
        className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          router.replace(`/trains/pnr-status?pnr=${value}`, { scroll: false });
        }}
      >
        <div className="flex-1">
          <label className="label" htmlFor="pnr">
            10-digit PNR number
          </label>
          <input
            id="pnr"
            className="field font-mono text-lg tracking-widest"
            inputMode="numeric"
            maxLength={10}
            placeholder="e.g. 4521378890"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        <button className="btn-primary py-3" disabled={value.length !== 10}>
          <Icon name="search" className="h-4 w-4" /> Check status
        </button>
      </form>

      <div className="mt-6">
        {pnr && !valid && <p className="card p-6 text-center text-sm text-red-600">A PNR has exactly 10 digits.</p>}
        {booking && now !== null && bookings && <TicketView booking={booking} now={now} editable={!!own} />}
        {!pnr && bookings && bookings.length > 0 && (
          <div className="card p-5">
            <p className="text-sm font-semibold">Your recent PNRs</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {bookings.slice(0, 6).map((b) => (
                <button
                  key={b.pnr}
                  onClick={() => {
                    setValue(b.pnr);
                    router.replace(`/trains/pnr-status?pnr=${b.pnr}`, { scroll: false });
                  }}
                  className="chip bg-brand-50 font-mono text-brand-700 ring-1 ring-brand-200"
                >
                  {b.pnr}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default function PnrPage() {
  return (
    <>
      <PageHero title="PNR Status" subtitle="See your booking status, current waitlist position and how likely the ticket is to confirm." />
      <PageBody>
        <div className="mx-auto max-w-3xl">
          <Suspense fallback={<div className="card h-28 animate-pulse" />}>
            <PnrForm />
          </Suspense>
          <p className="mt-6 text-center text-xs text-slate-500">
            PNRs booked in this browser show their real (demo) status. Any other 10-digit number shows a generated sample ticket.
          </p>
        </div>
      </PageBody>
    </>
  );
}
