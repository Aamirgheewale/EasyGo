// Tatkal predictions: how fast a train/class sells out when the window opens,
// the chance of getting a seat with and without a prepared "Tatkal kit",
// and a Plan B if it doesn't work out.

import type { Availability } from "../availability";
import type { PassengerInput } from "../bookings";
import { coachCount } from "../coaches";
import { addDays, dayStartMin, weekday } from "../dates";
import { fareFor } from "../fare";
import { seeded } from "../rng";
import { searchJourneys, type Journey } from "../search";
import type { ClassCode, Train } from "../trains";
import { CLASS_INFO, TYPE_INFO } from "../trains";
import { rankJourneys, type Ranked } from "./rank";

export const KIT_SECONDS = 35; // typical time to book with everything saved
export const MANUAL_SECONDS = 110; // typical time typing everything at 10:00

const DEMAND: Record<ClassCode, number> = { SL: 0.92, "3A": 0.86, "3E": 0.62, "2A": 0.52, "2S": 0.62, CC: 0.58, EC: 0.36, "1A": 0.3 };

export function isAC(cls: ClassCode) {
  return CLASS_INFO[cls].ac;
}

/** Minute (IST-shifted epoch) at which Tatkal opens for a journey date. */
export function tatkalOpensAt(journeyDate: string, cls: ClassCode): number {
  return dayStartMin(addDays(journeyDate, -1)) + (isAC(cls) ? 600 : 660);
}

export type TatkalPrediction = {
  seats: number;
  /** Seconds until Tatkal seats run out (null = rarely sells out). */
  sellout: number | null;
  withKit: number;
  manual: number;
  demand: "Extreme" | "High" | "Moderate" | "Low";
  tip: string;
};

function chanceAt(t: number, sellout: number | null): number {
  if (sellout === null) return 97;
  return Math.max(2, Math.min(98, Math.round(100 / (1 + Math.exp((t - sellout) / (0.22 * sellout + 8))))));
}

export function predictTatkal(train: Train, cls: ClassCode, date: string): TatkalPrediction {
  const r = seeded(`tq|${train.number}|${cls}|${date}`);
  const d =
    DEMAND[cls] + (TYPE_INFO[train.type].premium ? 0.08 : 0) + ([0, 5, 6].includes(weekday(date)) ? 0.08 : 0) + (r.next() - 0.5) * 0.3;
  const seats = Math.max(8, Math.round(coachCount(train, cls) * CLASS_INFO[cls].seats * 0.3));
  const sellout = d < 0.45 ? null : Math.max(12, Math.round(20 + (1.3 - d) * (1.3 - d) * 900));
  const withKit = chanceAt(KIT_SECONDS, sellout);
  const manual = chanceAt(MANUAL_SECONDS, sellout);
  const demand = sellout === null ? "Low" : sellout < 60 ? "Extreme" : sellout < 180 ? "High" : "Moderate";
  const tip =
    sellout === null
      ? "Seats usually last, so you don't need to rush."
      : sellout < 60
        ? `Sells out in about ${sellout} seconds. Have your kit ready and be signed in by ${isAC(cls) ? "9:55" : "10:55"}.`
        : sellout < 180
          ? `Sells out in about ${Math.round(sellout / 60)} min${sellout >= 120 ? "s" : ""}. A saved kit makes a big difference.`
          : "Usually lasts several minutes. Book calmly, but don't wait too long.";
  return { seats, sellout, withKit, manual, demand, tip };
}

/** What a Tatkal attempt sees, `secondsAfterOpen` after the window opens. */
export function tatkalAvailabilityAt(train: Train, cls: ClassCode, date: string, secondsAfterOpen: number): Availability {
  const p = predictTatkal(train, cls, date);
  if (p.sellout === null || secondsAfterOpen <= p.sellout) {
    const left = p.sellout === null ? Math.round(p.seats * 0.6) : Math.max(1, Math.round(p.seats * (1 - secondsAfterOpen / p.sellout)));
    return { kind: "AVL", count: left, label: `AVL ${left}`, chance: 100, bookable: true };
  }
  const wl = Math.round((secondsAfterOpen - p.sellout) / 3) + 1;
  if (wl > 80) return { kind: "REGRET", count: 0, label: "Regret", chance: null, bookable: false, note: "Tatkal quota full" };
  const chance = Math.max(3, Math.round(45 - wl * 0.8));
  return { kind: "WL", count: wl, label: `TQWL ${wl}`, chance, bookable: true };
}

export type TatkalOption = { journey: Journey; cls: ClassCode; prediction: TatkalPrediction };

/** Every train/class on a route for tomorrow's Tatkal, best odds first. */
export function tatkalOptions(from: string, to: string, date: string): TatkalOption[] {
  const out: TatkalOption[] = [];
  for (const j of searchJourneys(from, to, date)) {
    if (!j.runsOnDate) continue;
    for (const cls of j.train.classes) out.push({ journey: j, cls, prediction: predictTatkal(j.train, cls, date) });
  }
  // odds first (in 10-point buckets), then the cheaper class, then earlier departure
  const fare = (o: TatkalOption) => fareFor(o.journey.train, o.cls, o.journey.km, "TQ").total;
  return out.sort(
    (a, b) => Math.round(b.prediction.withKit / 10) - Math.round(a.prediction.withKit / 10) || fare(a) - fare(b) || a.journey.depMin - b.journey.depMin,
  );
}

export type PlanB = { tatkal: TatkalOption[]; general: Ranked[] };

export function planB(from: string, to: string, date: string, today: string, exclude?: { train: string; cls: ClassCode }, minutesLate = 0): PlanB {
  // once the window has been open for a while, other Tatkal trains are gone too
  const tatkal = (minutesLate > 10 ? [] : tatkalOptions(from, to, date))
    .filter((o) => !(exclude && o.journey.train.number === exclude.train && o.cls === exclude.cls))
    .slice(0, 3);
  const general = rankJourneys(searchJourneys(from, to, date), "GN", today, { prefer: "sure" })
    .filter((r) => r.pick && r.pick.confirm >= 40)
    .slice(0, 3);
  return { tatkal, general };
}

// ---- Tatkal kit (saved in the browser) ------------------------------------

export type TatkalKit = {
  from: string;
  to: string;
  trainNumber: string;
  cls: ClassCode;
  passengers: PassengerInput[];
  email: string;
  phone: string;
  payment: "upi" | "card" | "nb";
  savedAt: number;
};

const KEY = "easygo.tatkalKit.v1";

export function loadKit(): TatkalKit | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TatkalKit) : null;
  } catch {
    return null;
  }
}

export function saveKit(kit: Omit<TatkalKit, "savedAt">) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...kit, savedAt: Date.now() }));
  window.dispatchEvent(new Event("easygo:kit"));
}

export function clearKit() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("easygo:kit"));
}
