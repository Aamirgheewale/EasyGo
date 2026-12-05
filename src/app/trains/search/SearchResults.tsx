"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { SearchForm, searchHref } from "@/components/SearchForm";
import { ClassTile, RunDays, TrainTitle, TypeChip } from "@/components/TrainBits";
import { BOOKING_WINDOW_DAYS, getAvailability, routeDayTone, type DayTone } from "@/lib/availability";
import { addDays, fmtDate, fmtDuration, fmtTime, isISODate, weekday } from "@/lib/dates";
import { QUOTAS, fareFor, type Quota } from "@/lib/fare";
import { useToday } from "@/lib/hooks";
import { BADGE_INFO, rankJourneys, type Badge } from "@/lib/ai/rank";
import { askEasyGo } from "@/components/AskEasyGo";
import { TIME_SLOTS, searchJourneys, type Journey } from "@/lib/search";
import { getStation } from "@/lib/stations";
import { CLASS_ORDER, TYPE_INFO, type ClassCode } from "@/lib/trains";

type Sort = "dep" | "arr" | "dur" | "name";

export function bookHref(j: Journey, cls: ClassCode, quota: Quota) {
  const p = new URLSearchParams({ train: j.train.number, from: j.fromStop.code, to: j.toStop.code, date: j.date, class: cls });
  if (quota !== "GN") p.set("quota", quota);
  return `/trains/book?${p}`;
}

export function SearchResults() {
  const sp = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const from = (sp.get("from") ?? "").toUpperCase();
  const to = (sp.get("to") ?? "").toUpperCase();
  const qp = sp.get("quota") as Quota | null;
  const quota: Quota = qp && QUOTAS.some((q) => q.code === qp) ? qp : "GN";
  const dateParam = sp.get("date");
  const date = isISODate(dateParam) ? dateParam : today ? addDays(today, 1) : null;

  const presetClass = sp.get("class") as ClassCode | null;
  const [classes, setClasses] = useState<ClassCode[]>(presetClass && CLASS_ORDER.includes(presetClass) ? [presetClass] : []);
  const [depSlots, setDepSlots] = useState<string[]>([]);
  const [arrSlots, setArrSlots] = useState<string[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [onlyAvl, setOnlyAvl] = useState(false);
  const [sort, setSort] = useState<Sort>("dep");
  const [showFilters, setShowFilters] = useState(false);

  const A = getStation(from);
  const B = getStation(to);
  const journeys = A && B && date ? searchJourneys(from, to, date) : [];

  if (!today || !date) return null;

  if (!A || !B) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <SearchForm initialFrom={from} initialTo={to} />
        <p className="mt-8 text-center text-slate-500">Choose a valid From and To station to see trains.</p>
      </div>
    );
  }

  const go = (d: string, q: Quota = quota) => router.replace(searchHref(from, to, d, q), { scroll: false });
  const toggle = <T,>(list: T[], v: T, set: (x: T[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const allClasses = CLASS_ORDER.filter((c) => journeys.some((j) => j.train.classes.includes(c)));
  const allCats = [...new Set(journeys.map((j) => TYPE_INFO[j.train.type].category))];
  const inSlot = (min: number, ids: string[]) =>
    ids.length === 0 || ids.some((id) => TIME_SLOTS.some((s) => s.id === id && (min % 1440) >= s.from && (min % 1440) < s.to));

  const running = journeys.filter((j) => j.runsOnDate);
  const notRunning = journeys.filter((j) => !j.runsOnDate);

  const filtered = running
    .filter((j) => classes.length === 0 || j.train.classes.some((c) => classes.includes(c)))
    .filter((j) => inSlot(j.depMin, depSlots) && inSlot(j.arrMin, arrSlots))
    .filter((j) => cats.length === 0 || cats.includes(TYPE_INFO[j.train.type].category))
    .filter((j) => !onlyAvl || j.train.classes.some((c) => getAvailability(j.train, date, c, quota, today).kind === "AVL"))
    .sort((a, b) =>
      sort === "dep" ? a.depMin - b.depMin : sort === "arr" ? a.arrMin - b.arrMin : sort === "dur" ? a.duration - b.duration : a.train.name.localeCompare(b.train.name),
    );

  const ranked = rankJourneys(filtered, quota, today, { classes });
  const badges = new Map<string, Badge[]>(ranked.map((r) => [r.journey.train.number, r.badges]));
  const bestWhy = ranked.find((r) => r.badges.includes("best"));

  const activeFilters = classes.length + depSlots.length + arrSlots.length + cats.length + (onlyAvl ? 1 : 0);

  const filters = (
    <div className="space-y-6">
      <FilterGroup title="Class">
        <div className="grid grid-cols-3 gap-2">
          {allClasses.map((c) => (
            <Toggle key={c} on={classes.includes(c)} onClick={() => toggle(classes, c, setClasses)}>
              {c}
            </Toggle>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Quota">
        <div className="space-y-1.5">
          {QUOTAS.map((q) => (
            <label key={q.code} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="quota" className="accent-brand-600" checked={quota === q.code} onChange={() => go(date, q.code)} />
              {q.name}
            </label>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title={`Departure from ${A.city}`}>
        <SlotPicker value={depSlots} onToggle={(id) => toggle(depSlots, id, setDepSlots)} />
      </FilterGroup>
      <FilterGroup title={`Arrival in ${B.city}`}>
        <SlotPicker value={arrSlots} onToggle={(id) => toggle(arrSlots, id, setArrSlots)} />
      </FilterGroup>
      <FilterGroup title="Train type">
        <div className="space-y-1.5">
          {allCats.map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="accent-brand-600" checked={cats.includes(c)} onChange={() => toggle(cats, c, setCats)} />
              {c}
            </label>
          ))}
        </div>
      </FilterGroup>
      <label className="flex cursor-pointer items-center justify-between rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-800">
        Only trains with available seats
        <input type="checkbox" className="accent-emerald-600" checked={onlyAvl} onChange={(e) => setOnlyAvl(e.target.checked)} />
      </label>
      {activeFilters > 0 && (
        <button
          className="w-full text-sm font-semibold text-brand-700"
          onClick={() => {
            setClasses([]);
            setDepSlots([]);
            setArrSlots([]);
            setCats([]);
            setOnlyAvl(false);
          }}
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="pb-6">
      <div className="bg-gradient-to-br from-brand-800 to-brand-600 pb-6 pt-5">
        <div className="mx-auto max-w-6xl px-4">
          <SearchForm key={`${from}${to}${date}`} initialFrom={from} initialTo={to} initialDate={date} quota={quota} compact />
        </div>
      </div>

      <DateStrip from={from} to={to} date={date} today={today} journeys={journeys} onPick={(d) => go(d)} />

      <div className="mx-auto mt-5 grid max-w-6xl gap-6 px-4 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-20 p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <Icon name="filter" className="h-4 w-4" /> Filters
            </h2>
            {filters}
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold">
                {A.city} → {B.city}
              </h1>
              <p className="text-sm text-slate-500">
                {filtered.length} of {running.length} trains · {fmtDate(date)}
                {quota !== "GN" && <> · {QUOTAS.find((q) => q.code === quota)?.name} quota</>}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button className="btn-ghost lg:hidden" onClick={() => setShowFilters(true)}>
                <Icon name="filter" className="h-4 w-4" /> Filters {activeFilters > 0 && `(${activeFilters})`}
              </button>
              <div className="flex overflow-hidden rounded-xl bg-white text-sm ring-1 ring-slate-200">
                {(
                  [
                    ["dep", "Departure"],
                    ["arr", "Arrival"],
                    ["dur", "Duration"],
                    ["name", "Name"],
                  ] as [Sort, string][]
                ).map(([k, l]) => (
                  <button key={k} onClick={() => setSort(k)} className={`px-3 py-2 font-medium ${sort === k ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {bestWhy && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-brand-200">
              <Icon name="sparkle" className="h-5 w-5 shrink-0 text-brand-600" />
              <p className="min-w-0 flex-1">
                <b>EasyGo suggests {bestWhy.journey.train.number} {bestWhy.journey.train.name}</b>: {bestWhy.why}.
              </p>
              <button className="btn-ghost bg-white px-3 py-1.5 text-xs" onClick={() => askEasyGo(`${A.city} to ${B.city} on ${fmtDate(date)}`)}>
                Ask EasyGo
              </button>
              <Link href={`/trains/class-guide?from=${from}&to=${to}#quiz`} className="btn-ghost bg-white px-3 py-1.5 text-xs">
                Help me pick a class
              </Link>
            </div>
          )}

          {quota === "TQ" && (
            <div className="mt-4 flex items-start gap-3 rounded-xl bg-sun-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <Icon name="bolt" className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">
                Tatkal opens one day before the journey: 10:00 AM for AC classes and 11:00 AM for Sleeper. Tatkal fares include an extra charge.
              </span>
              <Link href={`/trains/tatkal?from=${from}&to=${to}`} className="font-semibold text-brand-700 underline">
                Open Tatkal assistant
              </Link>
            </div>
          )}

          <div className="mt-4 space-y-4">
            {filtered.map((j, i) => (
              <div key={j.train.number}>
                <JourneyCard j={j} quota={quota} today={today} highlight={classes} badges={badges.get(j.train.number) ?? []} />
                {i === 1 && (
                  <div className="mt-4 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-ink to-brand-800 p-5 text-white">
                    <Icon name="shield" className="h-8 w-8 shrink-0 text-sun" />
                    <div>
                      <p className="font-semibold">Waitlisted? Add EasyGo Flex.</p>
                      <p className="text-sm text-slate-300">If your ticket doesn&apos;t confirm, you get the full fare back plus a travel voucher.</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {running.length === 0 && (
              <div className="card p-10 text-center">
                <Icon name="train" className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 font-semibold">No trains run on {fmtDate(date)} for this route</p>
                <p className="mt-1 text-sm text-slate-500">Try another date from the strip above, or check nearby stations.</p>
              </div>
            )}
            {running.length > 0 && filtered.length === 0 && (
              <div className="card p-8 text-center text-sm text-slate-500">No trains match your filters.</div>
            )}
          </div>

          {notRunning.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Not running on {fmtDate(date).split(",")[0]}</h2>
              <div className="mt-3 space-y-2">
                {notRunning.map((j) => (
                  <div key={j.train.number} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/60 px-4 py-3 text-sm ring-1 ring-slate-200">
                    <TrainTitle train={j.train} />
                    <span className="text-slate-500">
                      {fmtTime(j.depMin)} → {fmtTime(j.arrMin)}
                    </span>
                    <RunDays train={j.train} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setShowFilters(false)}>
          <div className="absolute inset-y-0 right-0 w-80 max-w-full overflow-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Filters</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Close">
                <Icon name="x" />
              </button>
            </div>
            {filters}
          </div>
        </div>
      )}
    </div>
  );
}

function JourneyCard({ j, quota, today, highlight, badges }: { j: Journey; quota: Quota; today: string; highlight: ClassCode[]; badges: Badge[] }) {
  const A = getStation(j.fromStop.code)!;
  const B = getStation(j.toStop.code)!;
  const arrDate = addDays(j.date, Math.floor(j.arrMin / 1440));
  return (
    <article className={`card p-4 md:p-5 ${badges.includes("best") ? "ring-2 ring-brand-400" : ""}`}>
      {badges.length > 0 && (
        <div className="-mt-1 mb-2 flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <span key={b} className={`chip px-2 py-0.5 text-[11px] ${BADGE_INFO[b].tone}`}>
              {b === "best" && <Icon name="sparkle" className="h-3 w-3" />}
              {BADGE_INFO[b].label}
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <TrainTitle train={j.train} className="text-base" />
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <TypeChip train={j.train} />
            <RunDays train={j.train} highlight={weekday(j.originDate)} />
            {j.train.pantry && (
              <span className="flex items-center gap-1">
                <Icon name="food" className="h-3.5 w-3.5" /> Pantry
              </span>
            )}
            <Link href={`/trains/live-status?train=${j.train.number}`} className="font-medium text-brand-700 hover:underline">
              Live status
            </Link>
            <Link href={`/train/${j.train.number}`} className="font-medium text-brand-700 hover:underline">
              Schedule
            </Link>
            <Link
              href={`/trains/class-guide?train=${j.train.number}&from=${j.fromStop.code}&to=${j.toStop.code}&date=${j.date}#quiz`}
              className="font-medium text-brand-700 hover:underline"
            >
              Which class?
            </Link>
          </div>
        </div>
        <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 sm:w-auto sm:min-w-96">
          <div>
            <p className="text-xl font-bold">{fmtTime(j.depMin)}</p>
            <p className="text-xs text-slate-500">
              {A.code} · {fmtDate(j.date)}
            </p>
          </div>
          <div className="text-center text-xs text-slate-500">
            {fmtDuration(j.duration)}
            <div className="relative my-1 h-px bg-slate-300">
              <span className="absolute -left-1 -top-1 h-2 w-2 rounded-full border-2 border-slate-300 bg-white" />
              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-slate-300" />
            </div>
            {j.km} km · {j.toIndex - j.fromIndex - 1} stops
          </div>
          <div className="text-right">
            <p className="text-xl font-bold">{fmtTime(j.arrMin)}</p>
            <p className="text-xs text-slate-500">
              {B.code} · {fmtDate(arrDate)}
            </p>
          </div>
        </div>
      </div>
      <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {CLASS_ORDER.filter((c) => j.train.classes.includes(c)).map((c) => (
          <ClassTile
            key={c}
            cls={c}
            fare={fareFor(j.train, c, j.km, quota).total}
            avail={getAvailability(j.train, j.date, c, quota, today)}
            href={bookHref(j, c, quota)}
            selected={highlight.includes(c)}
          />
        ))}
      </div>
    </article>
  );
}

const TONE: Record<DayTone, { text: string; cls: string }> = {
  available: { text: "Available", cls: "text-emerald-600" },
  filling: { text: "Filling fast", cls: "text-amber-600" },
  few: { text: "Few seats", cls: "text-red-600" },
  none: { text: "No trains", cls: "text-slate-400" },
};

function DateStrip({ from, to, date, today, journeys, onPick }: { from: string; to: string; date: string; today: string; journeys: Journey[]; onPick: (d: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>("[data-active]");
    if (box && el) box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
  }, [date]);
  const days = Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => addDays(today, i));
  const scroll = (dx: number) => ref.current?.scrollBy({ left: dx, behavior: "smooth" });
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-1 px-2">
        <button onClick={() => scroll(-480)} className="p-2 text-slate-500" aria-label="Earlier dates">
          <Icon name="chevron" className="h-4 w-4 rotate-180" />
        </button>
        <div ref={ref} className="relative flex flex-1 overflow-x-auto [scrollbar-width:none]">
          {days.map((d) => {
            const runningTrains = journeys.filter((j) => searchRuns(j, d)).map((j) => j.train);
            const tone = TONE[routeDayTone(runningTrains, d)];
            const active = d === date;
            return (
              <button
                key={d}
                data-active={active || undefined}
                onClick={() => onPick(d)}
                className={`min-w-28 shrink-0 border-b-2 px-3 py-2.5 text-center transition ${active ? "border-brand-600 bg-brand-50" : "border-transparent hover:bg-slate-50"}`}
              >
                <span className={`block text-sm ${active ? "font-bold text-brand-700" : "font-medium"}`}>{fmtDate(d)}</span>
                <span className={`block text-xs font-medium ${tone.cls}`}>{tone.text}</span>
              </button>
            );
          })}
        </div>
        <button onClick={() => scroll(480)} className="p-2 text-slate-500" aria-label="Later dates">
          <Icon name="chevron" className="h-4 w-4" />
        </button>
      </div>
      <span className="sr-only">
        Dates for {from} to {to}
      </span>
    </div>
  );
}

function searchRuns(j: Journey, boardingDate: string) {
  const origin = addDays(boardingDate, -(j.fromStop.day - 1));
  return j.train.runDays[weekday(origin)];
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      {children}
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-lg px-2 py-1.5 text-sm font-semibold ring-1 transition ${on ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-slate-700 ring-slate-200 hover:ring-brand-300"}`}>
      {children}
    </button>
  );
}

function SlotPicker({ value, onToggle }: { value: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TIME_SLOTS.map((s) => (
        <button
          key={s.id}
          onClick={() => onToggle(s.id)}
          className={`rounded-lg px-2 py-1.5 text-left ring-1 transition ${value.includes(s.id) ? "bg-brand-600 text-white ring-brand-600" : "bg-white ring-slate-200 hover:ring-brand-300"}`}
        >
          <span className="block text-xs font-semibold">{s.range}</span>
          <span className={`block text-[11px] ${value.includes(s.id) ? "text-brand-100" : "text-slate-500"}`}>{s.label}</span>
        </button>
      ))}
    </div>
  );
}
