"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { RunDays, TypeChip } from "@/components/TrainBits";
import { fmtDuration, fmtTime } from "@/lib/dates";
import { getStation } from "@/lib/stations";
import { TRAINS, TYPE_INFO, trainDuration } from "@/lib/trains";

const CATS = [...new Set(Object.values(TYPE_INFO).map((t) => t.category))];

export default function FindTrainPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const query = q.trim().toLowerCase();
  const list = TRAINS.filter(
    (t) =>
      (!cat || TYPE_INFO[t.type].category === cat) &&
      (!query ||
        t.number.startsWith(query) ||
        t.name.toLowerCase().includes(query) ||
        t.stops.some((s) => s.code.toLowerCase() === query || getStation(s.code)?.city.toLowerCase().startsWith(query))),
  );

  return (
    <>
      <PageHero title="Find a Train" subtitle="Search by train number, name, or a station or city it passes through." />
      <PageBody>
        <div className="card flex flex-col gap-3 p-5 md:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="field pl-9 text-base" placeholder="12301, Rajdhani, Pune, NDLS…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          </div>
          <select className="field md:w-56" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All train types</option>
            {CATS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <p className="mt-4 text-sm text-slate-500">{list.length} trains</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {list.slice(0, 120).map((t) => (
            <Link key={t.number} href={`/train/${t.number}`} className="card p-4 transition hover:ring-brand-300">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">
                  <span className="text-brand-700">{t.number}</span> {t.name}
                </p>
                <TypeChip train={t} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
                <span>
                  {t.from} {fmtTime(t.stops[0].dep!)} → {t.to} {fmtTime(t.stops[t.stops.length - 1].arr!)}
                  <span className="text-slate-400"> · {fmtDuration(trainDuration(t))}</span>
                </span>
                <RunDays train={t} />
              </div>
            </Link>
          ))}
        </div>
        {list.length > 120 && <p className="mt-4 text-center text-sm text-slate-500">Showing 120 of {list.length}. Refine your search to see more.</p>}
      </PageBody>
    </>
  );
}
