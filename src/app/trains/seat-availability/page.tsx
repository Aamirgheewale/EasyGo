"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PageBody, PageHero } from "@/components/PageHero";
import { ClassTile } from "@/components/TrainBits";
import { TrainPicker } from "@/components/TrainPicker";
import { getAvailability } from "@/lib/availability";
import { addDays, fmtDate, fmtTime } from "@/lib/dates";
import { QUOTAS, fareFor, type Quota } from "@/lib/fare";
import { useToday } from "@/lib/hooks";
import { journeyOn } from "@/lib/search";
import { getStation } from "@/lib/stations";
import { CLASS_INFO, CLASS_ORDER, getTrain, type ClassCode } from "@/lib/trains";

function Seats() {
  const sp = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const train = getTrain(sp.get("train"));
  if (!today) return <div className="card h-28 animate-pulse" />;

  const from = train?.stops.some((s) => s.code === sp.get("from")) ? sp.get("from")! : train?.from;
  const to = train?.stops.some((s) => s.code === sp.get("to")) ? sp.get("to")! : train?.to;
  const cls = (train?.classes.includes(sp.get("class") as ClassCode) ? sp.get("class") : train?.classes.find((c) => c === "3A" || c === "CC") ?? train?.classes[0]) as ClassCode | undefined;
  const quota = (QUOTAS.some((q) => q.code === sp.get("quota")) ? sp.get("quota") : "GN") as Quota;

  const set = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ train: train?.number ?? "", from: from ?? "", to: to ?? "", class: cls ?? "", quota, ...patch });
    router.replace(`/trains/seat-availability?${p}`, { scroll: false });
  };

  const fi = train?.stops.findIndex((s) => s.code === from) ?? -1;
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i + 1));

  return (
    <>
      <div className="card grid gap-3 p-5 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] md:items-end">
        <TrainPicker key={train?.number} value={train?.number} onPick={(t) => router.replace(`/trains/seat-availability?train=${t.number}`, { scroll: false })} />
        {train && (
          <>
            <div>
              <label className="label">From</label>
              <select className="field" value={from} onChange={(e) => set({ from: e.target.value })}>
                {train.stops.slice(0, -1).map((s) => (
                  <option key={s.code} value={s.code}>
                    {getStation(s.code)?.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">To</label>
              <select className="field" value={to} onChange={(e) => set({ to: e.target.value })}>
                {train.stops.slice(fi + 1).map((s) => (
                  <option key={s.code} value={s.code}>
                    {getStation(s.code)?.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Class</label>
              <select className="field" value={cls} onChange={(e) => set({ class: e.target.value })}>
                {CLASS_ORDER.filter((c) => train.classes.includes(c)).map((c) => (
                  <option key={c} value={c}>
                    {c} · {CLASS_INFO[c].name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quota</label>
              <select className="field" value={quota} onChange={(e) => set({ quota: e.target.value })}>
                {QUOTAS.map((q) => (
                  <option key={q.code} value={q.code}>
                    {q.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {train && from && to && cls && (
        <div className="mt-6">
          <h2 className="font-semibold">Next 30 days · {getStation(from)?.city} → {getStation(to)?.city}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {days.map((d) => {
              const j = journeyOn(train, from, to, d);
              if (!j) return null;
              if (!j.runsOnDate)
                return (
                  <div key={d} className="rounded-xl bg-white/50 p-3 text-sm text-slate-400 ring-1 ring-slate-200">
                    <p className="font-medium">{fmtDate(d)}</p>
                    <p className="text-xs">Doesn&apos;t run</p>
                  </div>
                );
              const a = getAvailability(train, d, cls, quota, today);
              const p = new URLSearchParams({ train: train.number, from, to, date: d, class: cls });
              if (quota !== "GN") p.set("quota", quota);
              return (
                <div key={d}>
                  <p className="mb-1 text-xs font-semibold text-slate-600">
                    {fmtDate(d)} · {fmtTime(j.depMin)}
                  </p>
                  <ClassTile cls={cls} fare={fareFor(train, cls, j.km, quota).total} avail={a} href={`/trains/book?${p}`} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

export default function SeatAvailabilityPage() {
  return (
    <>
      <PageHero title="Seat Availability" subtitle="Check seats on a train for the next 30 days and book the best date." />
      <PageBody>
        <Suspense fallback={<div className="card h-28 animate-pulse" />}>
          <Seats />
        </Suspense>
      </PageBody>
    </>
  );
}
