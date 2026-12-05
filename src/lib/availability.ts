import { addDays, diffDays, fmtDate, todayISO, weekday } from "./dates";
import type { Quota } from "./fare";
import { seeded } from "./rng";
import type { ClassCode, Train } from "./trains";
import { TYPE_INFO } from "./trains";

export const BOOKING_WINDOW_DAYS = 60;

export type AvailKind = "AVL" | "RAC" | "WL" | "REGRET" | "NA" | "DEPARTED";

export type Availability = {
  kind: AvailKind;
  count: number;
  label: string;
  /** Chance of confirmation in percent (for RAC / WL). */
  chance: number | null;
  bookable: boolean;
  note?: string;
};

const CLASS_DEMAND: Record<ClassCode, number> = { SL: 0.22, "3A": 0.18, "3E": 0.1, "2S": 0.18, CC: 0.08, "2A": 0.04, EC: -0.04, "1A": -0.06 };
const RAC_CLASSES: ClassCode[] = ["SL", "3A", "3E", "2A", "2S", "CC"];

/** Seat availability for a train, journey date (at the boarding station), class and quota. */
export function getAvailability(train: Train, date: string, cls: ClassCode, quota: Quota = "GN", today = todayISO()): Availability {
  const daysOut = diffDays(today, date);
  if (daysOut < 0) return { kind: "DEPARTED", count: 0, label: "Departed", chance: null, bookable: false };
  if (daysOut > BOOKING_WINDOW_DAYS)
    return { kind: "NA", count: 0, label: "Not open yet", chance: null, bookable: false, note: `Booking opens on ${fmtDate(addDays(date, -BOOKING_WINDOW_DAYS))}` };
  if (quota === "TQ" && daysOut !== 1) {
    const ac = cls !== "SL" && cls !== "2S";
    return {
      kind: "NA",
      count: 0,
      label: daysOut === 0 ? "Tatkal closed" : "Tatkal not open",
      chance: null,
      bookable: false,
      note: daysOut === 0 ? "Tatkal closes a day before departure" : `Tatkal opens ${fmtDate(addDays(date, -1))}, ${ac ? "10:00" : "11:00"} AM`,
    };
  }

  const r = seeded(`${train.number}|${date}|${cls}|${quota}`);
  const weekend = [0, 5, 6].includes(weekday(date)) ? 0.05 : 0;
  const near = 1 - Math.min(daysOut, BOOKING_WINDOW_DAYS) / BOOKING_WINDOW_DAYS;
  const popularity = TYPE_INFO[train.type].premium ? 0.04 : 0;
  const quotaAdj = quota === "TQ" ? 0.05 : quota === "LD" || quota === "SS" ? -0.15 : 0;
  const score = r.next() * 0.5 + near * near * 0.45 + CLASS_DEMAND[cls] * 0.6 + weekend + popularity + quotaAdj;

  if (score < 0.55) {
    const n = Math.floor((0.55 - score) * 380) + 26;
    return { kind: "AVL", count: n, label: `AVL ${n}`, chance: 100, bookable: true };
  }
  if (score < 0.68) {
    const n = r.int(1, 25);
    return { kind: "AVL", count: n, label: `AVL ${n}`, chance: 100, bookable: true, note: "Few seats left" };
  }
  if (score < 0.78 && RAC_CLASSES.includes(cls)) {
    const n = r.int(1, 40);
    return { kind: "RAC", count: n, label: `RAC ${n}`, chance: Math.max(88, 99 - Math.floor(n / 4)), bookable: true };
  }
  if (score < (quota === "TQ" ? 1.0 : 1.18)) {
    const n = Math.max(1, Math.floor((score - 0.72) * 420));
    const chance = Math.round(Math.max(4, Math.min(97, 96 - n * 1.15 + Math.min(daysOut, 30) * 0.9 - (cls === "SL" ? 6 : 0))));
    return { kind: "WL", count: n, label: `${quota === "TQ" ? "TQWL" : "WL"} ${n}`, chance, bookable: true };
  }
  return { kind: "REGRET", count: 0, label: "Regret", chance: null, bookable: false, note: "Waiting list is full" };
}

export function chanceLabel(chance: number | null): { text: string; tone: "good" | "ok" | "bad" } | null {
  if (chance === null || chance >= 100) return null;
  if (chance >= 75) return { text: `${chance}% chance · High`, tone: "good" };
  if (chance >= 40) return { text: `${chance}% chance · Medium`, tone: "ok" };
  return { text: `${chance}% chance · Low`, tone: "bad" };
}

export type DayTone = "available" | "filling" | "few" | "none";

/** Summary used by the date strip on the results page. */
export function routeDayTone(trains: Train[], date: string, classes: ClassCode[] = []): DayTone {
  let avl = 0;
  let total = 0;
  for (const t of trains) {
    const cls = classes.find((c) => t.classes.includes(c)) ?? (t.classes.includes("3A") ? "3A" : t.classes.includes("CC") ? "CC" : t.classes[0]);
    const a = getAvailability(t, date, cls);
    if (a.kind === "NA" || a.kind === "DEPARTED") continue;
    total++;
    if (a.kind === "AVL") avl++;
  }
  if (!total) return "none";
  const ratio = avl / total;
  if (ratio >= 0.6) return "available";
  if (ratio >= 0.3) return "filling";
  return "few";
}
