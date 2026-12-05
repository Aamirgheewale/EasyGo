import { addDays, weekday } from "./dates";
import { cityStations } from "./stations";
import type { Stop, Train } from "./trains";
import { TRAINS, runsOn } from "./trains";

export type Journey = {
  train: Train;
  fromStop: Stop;
  toStop: Stop;
  fromIndex: number;
  toIndex: number;
  /** Departure date at the boarding station. */
  date: string;
  /** Date the train leaves its origin. */
  originDate: string;
  /** Minutes from boarding-day midnight. */
  depMin: number;
  arrMin: number;
  duration: number;
  km: number;
  runsOnDate: boolean;
};

/** Build a journey on a train between two of its stops, boarding on `date`. */
export function journeyOn(train: Train, fromCode: string, toCode: string, date: string): Journey | null {
  const fi = train.stops.findIndex((s) => s.code === fromCode);
  const ti = train.stops.findIndex((s) => s.code === toCode);
  if (fi < 0 || ti <= fi) return null;
  return makeJourney(train, fi, ti, date);
}

function makeJourney(train: Train, fi: number, ti: number, date: string): Journey {
  const fromStop = train.stops[fi];
  const toStop = train.stops[ti];
  const dep = fromStop.dep!;
  const arr = toStop.arr!;
  const originDate = addDays(date, -(fromStop.day - 1));
  const dayShift = (fromStop.day - 1) * 1440;
  return {
    train,
    fromStop,
    toStop,
    fromIndex: fi,
    toIndex: ti,
    date,
    originDate,
    depMin: dep - dayShift,
    arrMin: arr - dayShift,
    duration: arr - dep,
    km: toStop.km - fromStop.km,
    runsOnDate: runsOn(train, weekday(originDate)),
  };
}

/** All trains between two stations (optionally including other stations in the same city). */
export function searchJourneys(from: string, to: string, date: string, nearby = true): Journey[] {
  const fromSet = new Set(nearby ? cityStations(from) : [from]);
  const toSet = new Set(nearby ? cityStations(to) : [to]);
  const out: Journey[] = [];
  for (const train of TRAINS) {
    const fi = train.stops.findIndex((s) => fromSet.has(s.code) && s.dep !== null);
    if (fi < 0) continue;
    let ti = -1;
    for (let i = train.stops.length - 1; i > fi; i--) {
      if (toSet.has(train.stops[i].code)) {
        ti = i;
        break;
      }
    }
    if (ti < 0) continue;
    out.push(makeJourney(train, fi, ti, date));
  }
  return out.sort((a, b) => a.depMin - b.depMin);
}

export function trainsForRoute(from: string, to: string): Train[] {
  return searchJourneys(from, to, "2026-01-01").map((j) => j.train);
}

export const TIME_SLOTS = [
  { id: "early", label: "Early Morning", range: "00:00 – 06:00", from: 0, to: 360 },
  { id: "morning", label: "Morning", range: "06:00 – 12:00", from: 360, to: 720 },
  { id: "midday", label: "Mid Day", range: "12:00 – 18:00", from: 720, to: 1080 },
  { id: "night", label: "Night", range: "18:00 – 24:00", from: 1080, to: 1440 },
] as const;

export const POPULAR_ROUTES: [string, string][] = [
  ["NDLS", "MMCT"], ["CSMT", "PUNE"], ["NDLS", "HWH"], ["SBC", "MAS"], ["NDLS", "JP"], ["MMCT", "ADI"],
  ["CSMT", "MAO"], ["NDLS", "LKO"], ["SBC", "MYS"], ["NDLS", "CDG"], ["SC", "SBC"], ["MAS", "CBE"],
  ["NDLS", "BSB"], ["HWH", "GHY"], ["LTT", "ERS"], ["NDLS", "ASR"],
];
