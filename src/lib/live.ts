import { addDays, dayStartMin, weekday } from "./dates";
import { seeded } from "./rng";
import type { Stop, Train } from "./trains";
import { runsOn } from "./trains";

export type LiveStopState = "passed" | "current" | "upcoming";

export type LiveStop = {
  stop: Stop;
  index: number;
  /** Absolute minutes (IST-shifted epoch). */
  schedArr: number | null;
  schedDep: number | null;
  expArr: number | null;
  expDep: number | null;
  delay: number;
  state: LiveStopState;
};

export type LiveStatus = {
  train: Train;
  originDate: string;
  runs: boolean;
  phase: "not-started" | "running" | "completed";
  /** Index of the last station reached (or -1). */
  lastIndex: number;
  atStation: boolean;
  /** 0..1 progress between lastIndex and lastIndex+1 when moving. */
  progress: number;
  currentKm: number;
  delay: number;
  stops: LiveStop[];
};

function delays(train: Train, originDate: string): number[] {
  const r = seeded(`live|${train.number}|${originDate}`);
  let d = r.chance(0.55) ? r.int(0, 6) : r.int(5, 40);
  return train.stops.map((s, i) => {
    if (i > 0) d = Math.max(0, d + r.int(-10, 16) - (s.halt > 5 ? 3 : 0));
    return d;
  });
}

export function liveStatus(train: Train, originDate: string, now: number): LiveStatus {
  const start = dayStartMin(originDate);
  const dl = delays(train, originDate);
  const stops: LiveStop[] = train.stops.map((s, i) => ({
    stop: s,
    index: i,
    schedArr: s.arr === null ? null : start + s.arr,
    schedDep: s.dep === null ? null : start + s.dep,
    expArr: s.arr === null ? null : start + s.arr + dl[i],
    expDep: s.dep === null ? null : start + s.dep + dl[i],
    delay: dl[i],
    state: "upcoming",
  }));

  const runs = runsOn(train, weekday(originDate));
  const first = stops[0];
  const last = stops[stops.length - 1];
  let phase: LiveStatus["phase"] = "running";
  let lastIndex = -1;
  let atStation = false;
  let progress = 0;

  if (!runs || now < (first.expDep ?? 0)) {
    phase = "not-started";
  } else if (now >= (last.expArr ?? 0)) {
    phase = "completed";
    lastIndex = stops.length - 1;
    atStation = true;
  } else {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const arrived = i === 0 || now >= (s.expArr ?? Infinity);
      if (!arrived) break;
      lastIndex = i;
      atStation = s.expDep !== null && now < s.expDep;
    }
    if (!atStation && lastIndex < stops.length - 1) {
      const a = stops[lastIndex].expDep!;
      const b = stops[lastIndex + 1].expArr!;
      progress = Math.min(1, Math.max(0, (now - a) / Math.max(1, b - a)));
    }
  }

  stops.forEach((s) => {
    if (phase === "completed" || s.index < lastIndex) s.state = "passed";
    else if (s.index === lastIndex) s.state = atStation ? "current" : "passed";
    else s.state = "upcoming";
  });

  const kmA = lastIndex >= 0 ? stops[lastIndex].stop.km : 0;
  const kmB = lastIndex >= 0 && lastIndex < stops.length - 1 ? stops[lastIndex + 1].stop.km : kmA;
  const currentKm = Math.round(kmA + (kmB - kmA) * progress);
  const delay = lastIndex >= 0 ? stops[lastIndex].delay : stops[0].delay;

  return { train, originDate, runs, phase, lastIndex, atStation, progress, currentKm, delay, stops };
}

/** The origin dates worth offering for a live-status lookup ("started today / yesterday / ..."). */
export function candidateOriginDates(train: Train, today: string): string[] {
  const days = train.stops[train.stops.length - 1].day;
  const out: string[] = [];
  for (let i = 0; i <= Math.max(1, days); i++) out.push(addDays(today, -i));
  return out;
}

export function delayText(min: number): string {
  if (min <= 0) return "On time";
  if (min < 60) return `${min} min late`;
  return `${Math.floor(min / 60)}h ${min % 60}m late`;
}
