"use client";

import { useState } from "react";
import { getStation } from "@/lib/stations";
import { getTrain, searchTrainsByText, type Train } from "@/lib/trains";
import { Icon } from "./Icon";

/** Text box that searches trains by number or name. */
export function TrainPicker({ value, onPick, label = "Train name or number" }: { value?: string; onPick: (t: Train) => void; label?: string }) {
  const initial = getTrain(value);
  const [q, setQ] = useState(initial ? `${initial.number} ${initial.name}` : "");
  const [open, setOpen] = useState(false);
  const results = open ? searchTrainsByText(q.replace(/^(\d{5}).*$/, "$1"), 8) : [];

  return (
    <div className="relative flex-1">
      <label className="label" htmlFor="train-picker">
        {label}
      </label>
      <div className="relative">
        <Icon name="train" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id="train-picker"
          className="field pl-9 text-base"
          autoComplete="off"
          placeholder="e.g. 12951 or Rajdhani"
          value={q}
          onFocus={(e) => {
            setOpen(true);
            e.target.select();
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) {
              e.preventDefault();
              setQ(`${results[0].number} ${results[0].name}`);
              setOpen(false);
              onPick(results[0]);
            }
          }}
        />
      </div>
      {open && q && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-auto rounded-xl bg-white p-1 shadow-xl ring-1 ring-slate-200">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">No trains found</li>}
          {results.map((t) => (
            <li
              key={t.number}
              onMouseDown={(e) => {
                e.preventDefault();
                setQ(`${t.number} ${t.name}`);
                setOpen(false);
                onPick(t);
              }}
              className="cursor-pointer rounded-lg px-3 py-2 hover:bg-brand-50"
            >
              <span className="text-sm font-semibold">
                <span className="text-brand-700">{t.number}</span> {t.name}
              </span>
              <span className="block text-xs text-slate-500">
                {getStation(t.from)?.name} → {getStation(t.to)?.name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
