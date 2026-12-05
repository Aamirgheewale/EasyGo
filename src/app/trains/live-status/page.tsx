"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { RunDays } from "@/components/TrainBits";
import { TrainPicker } from "@/components/TrainPicker";
import { fmtDate, fmtTime, isISODate, minToISO, weekday } from "@/lib/dates";
import { useNowMin, useToday } from "@/lib/hooks";
import { candidateOriginDates, delayText, liveStatus, type LiveStop } from "@/lib/live";
import { getStation } from "@/lib/stations";
import { getTrain, runsOn } from "@/lib/trains";

function Live() {
  const sp = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const now = useNowMin();
  const train = getTrain(sp.get("train"));
  const startParam = sp.get("start");

  if (!today || now === null) return <div className="card h-28 animate-pulse" />;

  const options = train ? candidateOriginDates(train, today) : [];
  const start =
    isISODate(startParam) ? startParam : (train && options.find((d) => runsOn(train, weekday(d)) && liveStatus(train, d, now).phase !== "not-started")) ?? options[0];
  const setParams = (num: string, s?: string) => router.replace(`/trains/live-status?train=${num}${s ? `&start=${s}` : ""}`, { scroll: false });

  const status = train && start ? liveStatus(train, start, now) : null;

  return (
    <>
      <div className="card flex flex-col gap-3 p-5 md:flex-row md:items-end">
        <TrainPicker key={train?.number} value={train?.number} onPick={(t) => setParams(t.number)} />
        {train && (
          <div>
            <label className="label">Started from {getStation(train.from)?.city} on</label>
            <div className="flex gap-1 overflow-x-auto">
              {options.map((d, i) => (
                <button
                  key={d}
                  onClick={() => setParams(train.number, d)}
                  className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium ring-1 ${d === start ? "bg-brand-600 text-white ring-brand-600" : "bg-white ring-slate-200"} ${runsOn(train, weekday(d)) ? "" : "opacity-50"}`}
                >
                  {i === 0 ? "Today" : i === 1 ? "Yesterday" : fmtDate(d)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!train && (
        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-600">Try one of these</p>
          <div className="flex flex-wrap gap-2">
            {["Rajdhani", "Vande Bharat", "Shatabdi", "Duronto"].map((k) => (
              <span key={k} className="chip bg-white text-slate-600 ring-1 ring-slate-200">
                type &ldquo;{k}&rdquo; above
              </span>
            ))}
          </div>
        </div>
      )}

      {status && train && (
        <div className="mt-6 space-y-5">
          <div className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/train/${train.number}`} className="font-bold hover:text-brand-700">
                  <span className="text-brand-700">{train.number}</span> {train.name}
                </Link>
                <div className="mt-1">
                  <RunDays train={train} highlight={weekday(status.originDate)} />
                </div>
              </div>
              <span className="chip bg-red-50 font-semibold text-red-600 ring-1 ring-red-100">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> LIVE · simulated
              </span>
            </div>
            <Headline status={status} />
          </div>

          <div className="card overflow-hidden">
            <div className="grid grid-cols-[1fr_80px_80px_90px] gap-2 bg-slate-50 px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-slate-500 sm:grid-cols-[1fr_100px_100px_120px]">
              <span>Station</span>
              <span>Arrival</span>
              <span>Departure</span>
              <span className="text-right">Delay</span>
            </div>
            <ol className="relative">
              {status.stops.map((s, i) => (
                <StopRow key={s.stop.code} s={s} last={i === status.stops.length - 1} moving={!status.atStation && status.phase === "running" && i === status.lastIndex} progress={status.progress} />
              ))}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

function Headline({ status }: { status: ReturnType<typeof liveStatus> }) {
  const s = status.stops;
  let title = "";
  let sub = "";
  if (!status.runs) {
    title = `Doesn't run on ${fmtDate(status.originDate)}`;
    sub = "Choose another start date above.";
  } else if (status.phase === "not-started") {
    title = `Yet to start from ${getStation(s[0].stop.code)?.name}`;
    sub = `Scheduled departure ${fmtTime(s[0].stop.dep!)} on ${fmtDate(status.originDate)}`;
  } else if (status.phase === "completed") {
    title = `Reached ${getStation(s[s.length - 1].stop.code)?.name}`;
    sub = `Arrived ${fmtTime(s[s.length - 1].expArr!)} · ${delayText(s[s.length - 1].delay)}`;
  } else if (status.atStation) {
    const c = s[status.lastIndex];
    title = `At ${getStation(c.stop.code)?.name}`;
    sub = `Platform ${c.stop.platform} · departs ${fmtTime(c.expDep!)} · ${delayText(c.delay)}`;
  } else {
    const a = s[status.lastIndex];
    const b = s[status.lastIndex + 1];
    title = `Between ${getStation(a.stop.code)?.city} and ${getStation(b.stop.code)?.city}`;
    sub = `Departed ${getStation(a.stop.code)?.name} at ${fmtTime(a.expDep!)} · next stop ETA ${fmtTime(b.expArr!)} · ${delayText(b.delay)}`;
  }
  const totalKm = s[s.length - 1].stop.km;
  const pct = status.phase === "not-started" ? 0 : Math.round((status.currentKm / totalKm) * 100);
  return (
    <div className="mt-5">
      <p className="text-xl font-bold">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{sub}</p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-slate-500">
        <span>{s[0].stop.code}</span>
        <span>
          {status.currentKm} / {totalKm} km
        </span>
        <span>{s[s.length - 1].stop.code}</span>
      </div>
    </div>
  );
}

function StopRow({ s, last, moving, progress }: { s: LiveStop; last: boolean; moving: boolean; progress: number }) {
  const st = getStation(s.stop.code)!;
  const passed = s.state === "passed";
  const current = s.state === "current";
  const dayOf = (m: number | null) => (m === null ? "" : fmtDate(minToISO(m)));
  return (
    <li className={`relative grid grid-cols-[1fr_80px_80px_90px] items-center gap-2 px-5 py-3 text-sm sm:grid-cols-[1fr_100px_100px_120px] ${current ? "bg-brand-50" : ""}`}>
      <span className="absolute bottom-0 left-[30px] top-0 w-0.5 bg-slate-200" style={{ top: 0, bottom: last ? "50%" : 0 }} />
      {passed && <span className="absolute left-[30px] top-0 w-0.5 bg-brand-500" style={{ bottom: last ? "50%" : 0 }} />}
      {moving && (
        <span className="absolute left-[22px] z-10 grid h-[18px] w-[18px] place-items-center rounded-full bg-brand-600 text-white shadow" style={{ top: `calc(50% + ${progress * 100}% - 9px)` }}>
          <Icon name="train" className="h-3 w-3" />
        </span>
      )}
      <span className="flex items-center gap-3 pl-[18px]">
        <span
          className={`relative z-[1] h-3 w-3 shrink-0 rounded-full border-2 ${current ? "border-brand-600 bg-white ring-4 ring-brand-200" : passed ? "border-brand-600 bg-brand-600" : "border-slate-300 bg-white"}`}
        />
        <span className="min-w-0">
          <span className={`block truncate font-medium ${passed ? "text-slate-500" : ""}`}>{st.name}</span>
          <span className="block text-xs text-slate-400">
            {st.code} · {s.stop.km} km · PF {s.stop.platform}
          </span>
        </span>
      </span>
      <Time sched={s.schedArr} exp={s.expArr} day={dayOf(s.expArr)} />
      <Time sched={s.schedDep} exp={s.expDep} day={dayOf(s.expDep)} />
      <span className={`text-right text-xs font-semibold ${s.delay === 0 ? "text-emerald-600" : s.delay < 30 ? "text-amber-600" : "text-red-600"}`}>{delayText(s.delay)}</span>
    </li>
  );
}

function Time({ sched, exp, day }: { sched: number | null; exp: number | null; day: string }) {
  if (sched === null || exp === null) return <span className="text-slate-300">—</span>;
  return (
    <span>
      <span className="block font-semibold">{fmtTime(exp)}</span>
      <span className="block text-[11px] text-slate-400">
        {exp !== sched ? <s>{fmtTime(sched)}</s> : day.split(",")[1]}
      </span>
    </span>
  );
}

export default function LiveStatusPage() {
  return (
    <>
      <PageHero title="Live Train Running Status" subtitle="Find out where your train is, how late it's running and when it reaches your station." />
      <PageBody>
        <Suspense fallback={<div className="card h-28 animate-pulse" />}>
          <Live />
        </Suspense>
      </PageBody>
    </>
  );
}

