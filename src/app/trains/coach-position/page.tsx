"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CoachStrip } from "@/components/CoachStrip";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { TrainPicker } from "@/components/TrainPicker";
import { composition, reversedAt } from "@/lib/coaches";
import { getStation } from "@/lib/stations";
import { CLASS_INFO, getTrain, type ClassCode } from "@/lib/trains";

function Coaches() {
  const sp = useSearchParams();
  const router = useRouter();
  const train = getTrain(sp.get("train"));
  const station = train?.stops.some((s) => s.code === sp.get("station")) ? sp.get("station")! : train?.from;
  const [coach, setCoach] = useState("");

  const reversed = train && station ? reversedAt(train, station) : false;
  const list = train ? composition(train) : [];
  const ordered = reversed ? [...list].reverse() : list;
  const pos = coach ? ordered.findIndex((c) => c.label.toUpperCase() === coach.toUpperCase()) : -1;

  return (
    <>
      <div className="card grid gap-3 p-5 md:grid-cols-[2fr_1fr_1fr] md:items-end">
        <TrainPicker key={train?.number} value={train?.number} onPick={(t) => router.replace(`/trains/coach-position?train=${t.number}`, { scroll: false })} />
        {train && (
          <>
            <div>
              <label className="label">Boarding station</label>
              <select className="field" value={station} onChange={(e) => router.replace(`/trains/coach-position?train=${train.number}&station=${e.target.value}`, { scroll: false })}>
                {train.stops.map((s) => (
                  <option key={s.code} value={s.code}>
                    {getStation(s.code)?.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Your coach</label>
              <input className="field uppercase" placeholder="e.g. B3" maxLength={4} value={coach} onChange={(e) => setCoach(e.target.value.trim())} />
            </div>
          </>
        )}
      </div>

      {train && station && (
        <div className="card mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              {train.number} {train.name} at {getStation(station)?.name}
            </h2>
            <span className="chip bg-slate-100 text-slate-600">
              Engine {reversed ? "at the far end" : "at the front"} · {list.length} coaches
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <Icon name="arrow" className={`h-4 w-4 ${reversed ? "rotate-180" : ""}`} /> Direction of travel
          </div>
          <div className="mt-4">
            <CoachStrip train={train} reversed={reversed} highlight={coach} />
          </div>
          {coach && (
            <p className={`mt-4 rounded-xl p-3 text-sm ${pos >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {pos >= 0
                ? `Coach ${coach.toUpperCase()} is number ${pos + 1} of ${ordered.length}, counted from the ${reversed ? "back of the train (engine end)" : "engine"}. Stand about ${Math.round(((pos + 0.5) / ordered.length) * 100)}% of the way along the platform.`
                : `This train has no coach ${coach.toUpperCase()}.`}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-500">
            {train.classes.map((c: ClassCode) => (
              <span key={c}>
                <b>{CLASS_INFO[c].prefix}</b> = {CLASS_INFO[c].name}
              </span>
            ))}
            <span>
              <b>GEN</b> = Unreserved
            </span>
            <span>
              <b>PC</b> = Pantry
            </span>
            <span>
              <b>SLR/EOG</b> = Luggage / power car
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default function CoachPositionPage() {
  return (
    <>
      <PageHero title="Coach Position" subtitle="See the order of coaches so you know where to stand on the platform." />
      <PageBody>
        <Suspense fallback={<div className="card h-28 animate-pulse" />}>
          <Coaches />
        </Suspense>
      </PageBody>
    </>
  );
}
