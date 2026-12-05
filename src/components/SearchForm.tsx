"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, fmtDate } from "@/lib/dates";
import type { Quota } from "@/lib/fare";
import { useToday } from "@/lib/hooks";
import { Icon } from "./Icon";
import { StationInput } from "./StationInput";

export function searchHref(from: string, to: string, date: string, quota: Quota = "GN") {
  const p = new URLSearchParams({ from, to, date });
  if (quota !== "GN") p.set("quota", quota);
  return `/trains/search?${p}`;
}

export function SearchForm({
  initialFrom = "",
  initialTo = "",
  initialDate,
  quota = "GN",
  compact = false,
}: {
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  quota?: Quota;
  compact?: boolean;
}) {
  const router = useRouter();
  const today = useToday();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [picked, setPicked] = useState<string | undefined>(initialDate);
  const [error, setError] = useState("");
  const date = picked ?? (today ? addDays(today, 1) : "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return setError("Choose both stations");
    if (from === to) return setError("From and To can't be the same");
    if (!date) return;
    setError("");
    router.push(searchHref(from, to, date, quota));
  }

  const quick = today
    ? [
        { label: "Tomorrow", d: addDays(today, 1), tatkal: true },
        { label: "Day after", d: addDays(today, 2), tatkal: false },
      ]
    : [];

  return (
    <form onSubmit={submit} className={compact ? "card p-3" : "card p-4 md:p-6"}>
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_1fr_auto]">
        <div className="rounded-xl border border-slate-200 px-4 py-2.5 focus-within:border-brand-500">
          <StationInput label="From" value={from} onChange={setFrom} />
        </div>
        <button
          type="button"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          className="mx-auto grid h-10 w-10 place-items-center self-center rounded-full border border-slate-200 bg-white text-brand-700 transition hover:rotate-180 hover:bg-brand-50"
          aria-label="Swap stations"
        >
          <Icon name="swap" className="h-4 w-4" />
        </button>
        <div className="rounded-xl border border-slate-200 px-4 py-2.5 focus-within:border-brand-500">
          <StationInput label="To" value={to} onChange={setTo} />
        </div>
        <div className="rounded-xl border border-slate-200 px-4 py-2.5 focus-within:border-brand-500">
          <label className="label" htmlFor="journey-date">
            Departure date
          </label>
          <input
            id="journey-date"
            type="date"
            className="w-full bg-transparent text-lg font-semibold outline-none"
            value={date}
            min={today ?? undefined}
            max={today ? addDays(today, 120) : undefined}
            onChange={(e) => setPicked(e.target.value)}
          />
          <p className="text-xs text-slate-500">{date ? fmtDate(date) : " "}</p>
        </div>
        <button type="submit" className="btn-primary h-full min-h-12 px-8 text-base">
          <Icon name="search" className="h-5 w-5" />
          Search
        </button>
      </div>
      {!compact && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {quick.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setPicked(q.d)}
              className={`chip ring-1 transition ${date === q.d ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-slate-700 ring-slate-200 hover:ring-brand-300"}`}
            >
              {q.label} · {fmtDate(q.d)}
              {q.tatkal && <span className={`ml-1 rounded px-1 text-[10px] font-semibold ${date === q.d ? "bg-white/20" : "bg-sun-50 text-amber-700"}`}>Tatkal open</span>}
            </button>
          ))}
          {error && <span className="ml-auto text-sm font-medium text-red-600">{error}</span>}
        </div>
      )}
      {compact && error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
