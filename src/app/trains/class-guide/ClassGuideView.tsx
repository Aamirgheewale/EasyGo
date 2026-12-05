"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BerthLayout } from "@/components/BerthLayout";
import { Icon } from "@/components/Icon";
import { StationInput } from "@/components/StationInput";
import { availTone } from "@/components/TrainBits";
import {
  BERTH_EXPLAINED,
  CLASS_GUIDE,
  recommendClasses,
  type AcPref,
  type Answers,
  type ClassOption,
  type Priority,
  type Trip,
  type Who,
} from "@/lib/ai/classGuide";
import { confirmScore } from "@/lib/ai/rank";
import { getAvailability } from "@/lib/availability";
import { addDays, fmtDate, isISODate } from "@/lib/dates";
import { fareFor, formatINR } from "@/lib/fare";
import { useToday } from "@/lib/hooks";
import { journeyOn, searchJourneys, type Journey } from "@/lib/search";
import { getStation } from "@/lib/stations";
import { CLASS_ORDER, TRAINS, getTrain, type ClassCode } from "@/lib/trains";

const ORDER: ClassCode[] = ["SL", "3E", "3A", "2A", "1A", "2S", "CC", "EC"];

function Dots({ n, label }: { n: number; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
      <span className="w-14">{label}</span>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-3 rounded-full ${i <= n ? "bg-brand-500" : "bg-slate-200"}`} />
      ))}
    </span>
  );
}

export function ClassGuideView() {
  const sp = useSearchParams();
  const today = useToday();
  const [open, setOpen] = useState<ClassCode | null>("3A");
  const [cmp, setCmp] = useState<[ClassCode, ClassCode]>(["SL", "3A"]);

  return (
    <div className="space-y-10">
      {/* class cards */}
      <section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER.map((c) => {
            const g = CLASS_GUIDE[c];
            const active = open === c;
            return (
              <button
                key={c}
                id={c}
                onClick={() => setOpen(active ? null : c)}
                className={`card scroll-mt-24 p-4 text-left transition hover:-translate-y-0.5 ${active ? "ring-2 ring-brand-500" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <span className="rounded-lg bg-ink px-2 py-1 font-mono text-sm font-bold text-white">{g.code}</span>
                  <span className="flex gap-1">
                    <span className={`chip ${g.ac ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-500"}`}>{g.ac ? "AC" : "Non-AC"}</span>
                    <span className={`chip ${g.sleeper ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}>{g.sleeper ? "Berth" : "Seat"}</span>
                  </span>
                </div>
                <p className="mt-3 font-semibold">{g.name}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{g.plain}</p>
                <div className="mt-3 space-y-1">
                  <Dots n={g.comfort} label="Comfort" />
                  <Dots n={g.privacy} label="Privacy" />
                  <Dots n={g.price} label="Price" />
                </div>
              </button>
            );
          })}
        </div>
        {open && (
          <div className="card mt-4 grid gap-6 p-5 md:grid-cols-[1fr_1.2fr]">
            <div>
              <h3 className="text-lg font-bold">
                {open}: {CLASS_GUIDE[open].name}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{CLASS_GUIDE[open].plain}</p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-emerald-700">Good for</p>
              <ul className="mt-1 space-y-1 text-sm">
                {CLASS_GUIDE[open].goodFor.map((x) => (
                  <li key={x} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-amber-700">Watch out</p>
              <ul className="mt-1 space-y-1 text-sm">
                {CLASS_GUIDE[open].watchOut.map((x) => (
                  <li key={x} className="flex gap-2">
                    <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-slate-500">
                Bedding: {CLASS_GUIDE[open].bedding ? "provided (sheets, pillow, blanket)" : "not provided"}
              </p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Coach layout (top view)</p>
              <BerthLayout layout={CLASS_GUIDE[open].layout} />
            </div>
          </div>
        )}
      </section>

      {/* quiz */}
      <Quiz key={sp.toString()} today={today} />

      {/* compare */}
      <section className="card p-5">
        <h2 className="text-lg font-bold">Compare two classes</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {[0, 1].map((i) => (
            <select
              key={i}
              className="field w-auto"
              value={cmp[i]}
              onChange={(e) => setCmp((c) => (i === 0 ? [e.target.value as ClassCode, c[1]] : [c[0], e.target.value as ClassCode]))}
            >
              {ORDER.map((c) => (
                <option key={c} value={c}>
                  {c} · {CLASS_GUIDE[c].name}
                </option>
              ))}
            </select>
          ))}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <tbody className="divide-y divide-slate-100">
              {(
                [
                  ["AC", (c: ClassCode) => (CLASS_GUIDE[c].ac ? "Yes" : "No")],
                  ["Sleep or sit", (c: ClassCode) => (CLASS_GUIDE[c].sleeper ? "Berth (lie down)" : "Seat")],
                  ["Bedding", (c: ClassCode) => (CLASS_GUIDE[c].bedding ? "Provided" : "Bring your own")],
                  ["Comfort", (c: ClassCode) => "★".repeat(CLASS_GUIDE[c].comfort) + "☆".repeat(5 - CLASS_GUIDE[c].comfort)],
                  ["Privacy", (c: ClassCode) => "★".repeat(CLASS_GUIDE[c].privacy) + "☆".repeat(5 - CLASS_GUIDE[c].privacy)],
                  ["Typical fare, 500 km", (c: ClassCode) => sampleFare(c)],
                  ["Best for", (c: ClassCode) => CLASS_GUIDE[c].goodFor[0]],
                ] as [string, (c: ClassCode) => string][]
              ).map(([k, f]) => (
                <tr key={k}>
                  <th className="w-44 py-2.5 text-left font-medium text-slate-500">{k}</th>
                  <td className="py-2.5 font-medium">{f(cmp[0])}</td>
                  <td className="py-2.5 font-medium">{f(cmp[1])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* berths */}
      <section className="card p-5">
        <h2 className="text-lg font-bold">What do LB, MB, UB, SL and SU mean?</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {BERTH_EXPLAINED.map(([code, name, text]) => (
            <div key={code} className="rounded-xl bg-slate-50 p-3">
              <p className="font-mono text-sm font-bold text-brand-700">{code}</p>
              <p className="text-sm font-semibold">{name}</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Q<T extends string>({ q, value, set, opts }: { q: string; value: T | null; set: (v: T) => void; opts: [T, string, string][] }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{q}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {opts.map(([v, label, icon]) => (
          <button
            key={v}
            onClick={() => set(v)}
            className={`rounded-xl px-3 py-2.5 text-left text-sm ring-1 transition ${value === v ? "bg-brand-600 font-semibold text-white ring-brand-600" : "bg-white ring-slate-200 hover:ring-brand-300"}`}
          >
            <span className="mr-1">{icon}</span> {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function sampleFare(cls: ClassCode): string {
  const t = TRAINS.find((x) => x.classes.includes(cls) && x.type !== "RAJ" && x.type !== "SHT" && x.type !== "VB") ?? TRAINS.find((x) => x.classes.includes(cls));
  return t ? `≈ ${formatINR(fareFor(t, cls, 500).total)}` : "–";
}

function Quiz({ today }: { today: string | null }) {
  const sp = useSearchParams();
  const ctxTrain = getTrain(sp.get("train"));
  const ctxDate = sp.get("date");
  const ctxJourney: Journey | null = ctxTrain && isISODate(ctxDate) ? journeyOn(ctxTrain, sp.get("from") ?? "", sp.get("to") ?? "", ctxDate) : null;

  const [trip, setTrip] = useState<Trip | null>(ctxJourney ? (ctxJourney.duration > 480 || ctxJourney.depMin % 1440 > 1140 ? "overnight" : "day") : null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [who, setWho] = useState<Who | null>(null);
  const [ac, setAc] = useState<AcPref | null>(null);
  const [budget, setBudget] = useState("");
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");
  const done = trip && priority && who && ac;

  let options: ClassOption[] = [];
  let scope = "";
  if (done && today) {
    if (ctxJourney) {
      scope = `on ${ctxJourney.train.number} ${ctxJourney.train.name}, ${fmtDate(ctxJourney.date)}`;
      options = ctxJourney.train.classes.map((c) => ({
        cls: c,
        fare: fareFor(ctxJourney.train, c, ctxJourney.km).total,
        avail: getAvailability(ctxJourney.train, ctxJourney.date, c, "GN", today),
      }));
    } else if (from && to && from !== to) {
      const date = addDays(today, 1);
      const js = searchJourneys(from, to, date).filter((j) => j.runsOnDate);
      scope = `for ${getStation(from)?.city} → ${getStation(to)?.city}, ${fmtDate(date)} (best train per class)`;
      const best = new Map<ClassCode, ClassOption>();
      for (const j of js)
        for (const c of j.train.classes) {
          const o = { cls: c, fare: fareFor(j.train, c, j.km).total, avail: getAvailability(j.train, date, c, "GN", today) };
          const cur = best.get(c);
          if (!cur || confirmScore(o.avail) > confirmScore(cur.avail!) || (confirmScore(o.avail) === confirmScore(cur.avail!) && o.fare < cur.fare!)) best.set(c, o);
        }
      options = CLASS_ORDER.filter((c) => best.has(c)).map((c) => best.get(c)!);
    } else {
      scope = "for a typical 500 km journey";
      options = CLASS_ORDER.map((c) => {
        const t = TRAINS.find((x) => x.classes.includes(c))!;
        return { cls: c, fare: fareFor(t, c, 500).total };
      });
    }
  }
  const answers: Answers | null = done ? { trip, priority, who, ac, budget: Number(budget) || undefined } : null;
  const recs = answers ? recommendClasses(answers, options).slice(0, 3) : [];

  return (
    <section id="quiz" className="card scroll-mt-24 overflow-hidden">
      <div className="flex items-center gap-3 bg-gradient-to-r from-ink to-brand-800 px-5 py-4 text-white">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
          <Icon name="check" />
        </span>
        <div>
          <h2 className="font-bold">Class recommender</h2>
          <p className="text-sm text-slate-300">
            {ctxJourney ? `Recommending for ${ctxJourney.train.number} ${ctxJourney.train.name}` : "Answer 4 quick questions to get a recommendation"}
          </p>
        </div>
        <span className="chip ml-auto bg-white/10 text-white">Smart guide · simulated AI</span>
      </div>
      <div className="grid gap-6 p-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <Q q="1. What kind of journey is it?" value={trip} set={setTrip} opts={[["overnight", "Overnight", "🌙"], ["day", "Daytime", "☀️"]]} />
          <Q
            q="2. What matters most?"
            value={priority}
            set={setPriority}
            opts={[["cheap", "Lowest price", "💰"], ["value", "Good value", "⚖️"], ["comfort", "Comfort", "🛋️"], ["privacy", "Privacy", "🔒"]]}
          />
          <Q q="3. Who's travelling?" value={who} set={setWho} opts={[["solo", "Just me", "🧍"], ["kids", "With kids", "🧒"], ["elderly", "Elderly", "👵"], ["group", "Group", "👥"]]} />
          <Q q="4. How important is AC?" value={ac} set={setAc} opts={[["need", "Must have", "❄️"], ["nice", "Nice to have", "🙂"], ["no", "Don't need", "🌬️"]]} />
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">Budget per person (optional)</label>
              <input className="field" inputMode="numeric" placeholder="e.g. 1500" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} />
            </div>
            {!ctxJourney && (
              <>
                <div className="rounded-xl border border-slate-200 px-3 py-1.5">
                  <StationInput label="From (optional)" value={from} onChange={setFrom} />
                </div>
                <div className="rounded-xl border border-slate-200 px-3 py-1.5">
                  <StationInput label="To (optional)" value={to} onChange={setTo} />
                </div>
              </>
            )}
          </div>
        </div>

        <div>
          {!done && (
            <div className="grid h-full place-items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Your recommendation appears here once you&apos;ve answered the 4 questions.
            </div>
          )}
          {done && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Recommendation {scope}</p>
              {recs.map((r, i) => {
                const g = CLASS_GUIDE[r.cls];
                const max = recs[0].score || 1;
                const href = ctxJourney
                  ? `/trains/book?train=${ctxJourney.train.number}&from=${ctxJourney.fromStop.code}&to=${ctxJourney.toStop.code}&date=${ctxJourney.date}&class=${r.cls}`
                  : from && to
                    ? `/trains/search?from=${from}&to=${to}&class=${r.cls}`
                    : null;
                return (
                  <div key={r.cls} className={`rounded-2xl p-4 ring-1 ${i === 0 ? "bg-brand-50 ring-brand-300" : "bg-white ring-slate-200"}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {i === 0 && <span className="chip bg-brand-600 text-white">Best match</span>}
                        <span className="font-mono font-bold">{r.cls}</span>
                        <span className="text-sm font-semibold">{g.name}</span>
                      </div>
                      <div className="text-right text-sm">
                        {r.fare !== undefined && <span className="font-bold">{formatINR(r.fare)}</span>}
                        {r.avail && <span className={`ml-2 text-xs font-semibold ${availTone(r.avail)}`}>{r.avail.label}</span>}
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(8, (r.score / max) * 100)}%` }} />
                    </div>
                    <ul className="mt-2 space-y-0.5 text-xs">
                      {r.reasons.map((x) => (
                        <li key={x} className="text-emerald-800">
                          ✓ {x}
                        </li>
                      ))}
                      {r.cautions.map((x) => (
                        <li key={x} className="text-amber-800">
                          ! {x}
                        </li>
                      ))}
                    </ul>
                    {href && i === 0 && (
                      <Link href={href} className="btn-primary mt-3 w-full py-2">
                        {ctxJourney ? `Book ${r.cls} on this train` : `Find trains with ${r.cls}`}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
