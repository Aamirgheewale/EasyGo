"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { addDays, fmtTime, weekday } from "@/lib/dates";
import { useNowMin, useToday } from "@/lib/hooks";
import { delayText, liveStatus } from "@/lib/live";
import { getStation } from "@/lib/stations";
import { TRAINS, runsOn } from "@/lib/trains";
import { Icon } from "./Icon";
import { StationInput } from "./StationInput";

type Row = {
  number: string;
  name: string;
  from: string;
  to: string;
  platform: number;
  schedArr: number | null;
  schedDep: number | null;
  expArr: number | null;
  expDep: number | null;
  delay: number;
  key: number;
  state: "passed" | "current" | "upcoming";
};

function boardFor(code: string, today: string, now: number, hours: number): Row[] {
  const rows: Row[] = [];
  for (const t of TRAINS) {
    const idx = t.stops.findIndex((s) => s.code === code);
    if (idx < 0) continue;
    for (let back = 0; back <= 3; back++) {
      const od = addDays(today, -back);
      if (!runsOn(t, weekday(od))) continue;
      const live = liveStatus(t, od, now);
      const s = live.stops[idx];
      const key = s.expArr ?? s.expDep!;
      const leaves = s.expDep ?? s.expArr!;
      if (leaves < now - 15 || key > now + hours * 60) continue;
      rows.push({
        number: t.number,
        name: t.name,
        from: t.from,
        to: t.to,
        platform: s.stop.platform,
        schedArr: s.schedArr,
        schedDep: s.schedDep,
        expArr: s.expArr,
        expDep: s.expDep,
        delay: s.delay,
        key,
        state: s.state,
      });
    }
  }
  return rows.sort((a, b) => a.key - b.key);
}

export function StationBoard({ mode }: { mode: "status" | "platform" }) {
  const sp = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const now = useNowMin();
  const code = getStation(sp.get("station"))?.code ?? "";
  const [hours, setHours] = useState(4);
  const [filter, setFilter] = useState("");
  const base = mode === "status" ? "/trains/station-status" : "/trains/platform-locator";

  if (!today || now === null) return <div className="card h-28 animate-pulse" />;
  const rows = code ? boardFor(code, today, now, hours).filter((r) => !filter || r.number.startsWith(filter) || r.name.toLowerCase().includes(filter.toLowerCase())) : [];
  const st = getStation(code);

  return (
    <>
      <div className="card grid gap-4 p-5 md:grid-cols-[2fr_1fr_1fr] md:items-end">
        <div className="rounded-xl border border-slate-200 px-4 py-2.5">
          <StationInput label="Station" value={code} onChange={(c) => router.replace(`${base}?station=${c}`, { scroll: false })} />
        </div>
        <div>
          <label className="label">Show next</label>
          <select className="field" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {[2, 4, 8, 12, 24].map((h) => (
              <option key={h} value={h}>
                {h} hours
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Filter trains</label>
          <input className="field" placeholder="Number or name" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
      </div>

      {st && (
        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">
              {st.name} <span className="text-slate-400">({st.code})</span>
            </h2>
            <span className="text-sm text-slate-500">
              Now {fmtTime(now)} · {rows.length} trains
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {rows.length === 0 && <div className="card p-8 text-center text-sm text-slate-500">No trains in this window. Try a longer time range.</div>}
            {rows.map((r) => (
              <div key={r.number + r.key} className={`card flex items-center gap-4 p-4 ${r.state === "current" ? "ring-2 ring-brand-400" : ""}`}>
                <div className={`grid shrink-0 place-items-center rounded-xl text-center ${mode === "platform" ? "h-16 w-16 bg-brand-600 text-white" : "h-12 w-12 bg-brand-50 text-brand-700"}`}>
                  <span className="text-[10px] font-medium uppercase opacity-80">PF</span>
                  <span className={`font-extrabold leading-none ${mode === "platform" ? "text-2xl" : "text-lg"}`}>{r.platform}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/trains/live-status?train=${r.number}`} className="font-semibold hover:text-brand-700">
                    <span className="text-brand-700">{r.number}</span> {r.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {getStation(r.from)?.city} → {getStation(r.to)?.city}
                    {r.state === "current" && <span className="ml-2 font-semibold text-brand-700">● On platform now</span>}
                    {r.state === "passed" && <span className="ml-2 text-slate-400">Departed</span>}
                  </p>
                </div>
                <div className="hidden text-right text-sm sm:block">
                  <p className="text-xs text-slate-500">Arr</p>
                  <p className="font-semibold">{r.expArr === null ? "Starts" : fmtTime(r.expArr)}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-xs text-slate-500">Dep</p>
                  <p className="font-semibold">{r.expDep === null ? "Ends" : fmtTime(r.expDep)}</p>
                </div>
                <div className={`w-24 text-right text-xs font-semibold ${r.delay === 0 ? "text-emerald-600" : r.delay < 30 ? "text-amber-600" : "text-red-600"}`}>{delayText(r.delay)}</div>
              </div>
            ))}
          </div>
          {mode === "platform" && (
            <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
              <Icon name="info" className="h-4 w-4 shrink-0" /> Platforms can change at short notice. Always check the station display boards.
            </p>
          )}
        </div>
      )}
    </>
  );
}
