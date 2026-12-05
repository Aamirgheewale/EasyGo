"use client";

import { useId, useRef, useState } from "react";
import { POPULAR_STATIONS, getStation, searchStations, type Station } from "@/lib/stations";
import { Icon } from "./Icon";

export function StationInput({
  label,
  value,
  onChange,
  placeholder = "City or station",
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const selected = getStation(value);
  const results: Station[] = q ? searchStations(q) : POPULAR_STATIONS.map((c) => getStation(c)!);

  function choose(s: Station) {
    onChange(s.code);
    setQ("");
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        className="w-full bg-transparent text-lg font-semibold text-ink outline-none placeholder:font-normal placeholder:text-slate-400"
        placeholder={selected ? `${selected.name}` : placeholder}
        value={open ? q : selected ? selected.name : ""}
        onFocus={() => {
          setOpen(true);
          setHi(0);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQ(e.target.value);
          setHi(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHi((h) => Math.min(h + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter" && open && results[hi]) {
            e.preventDefault();
            choose(results[hi]);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      <p className="truncate text-xs text-slate-500">{selected ? `${selected.code} · ${selected.city}, ${selected.state}` : " "}</p>
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 min-w-64 overflow-auto rounded-xl bg-white p-1 shadow-xl ring-1 ring-slate-200"
        >
          {!q && <li className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Popular stations</li>}
          {results.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">No station found</li>}
          {results.map((s, i) => (
            <li
              key={s.code}
              role="option"
              aria-selected={i === hi}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(s);
              }}
              onMouseEnter={() => setHi(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === hi ? "bg-brand-50" : ""}`}
            >
              <Icon name="station" className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{s.name}</span>
                <span className="block truncate text-xs text-slate-500">
                  {s.city}, {s.state}
                </span>
              </span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">{s.code}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
