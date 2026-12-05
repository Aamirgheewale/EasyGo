// "Best pick" ranking of journeys: blends duration, price, confirmation chance
// and a sensible departure time into one score, and labels the winners.

import { getAvailability, type Availability } from "../availability";
import { fareFor, type Quota } from "../fare";
import type { Journey } from "../search";
import type { ClassCode } from "../trains";
import { CLASS_ORDER } from "../trains";

export type Badge = "best" | "fastest" | "cheapest" | "surest";

export const BADGE_INFO: Record<Badge, { label: string; tone: string }> = {
  best: { label: "Best pick", tone: "bg-brand-600 text-white" },
  fastest: { label: "Fastest", tone: "bg-sky-100 text-sky-800" },
  cheapest: { label: "Cheapest likely-confirm", tone: "bg-emerald-100 text-emerald-800" },
  surest: { label: "Best chance of a seat", tone: "bg-violet-100 text-violet-800" },
};

export type ClassPick = { cls: ClassCode; fare: number; avail: Availability; confirm: number };

export type Ranked = {
  journey: Journey;
  pick: ClassPick | null;
  score: number;
  badges: Badge[];
  why: string;
};

export type RankPrefs = {
  classes?: ClassCode[];
  ac?: boolean;
  budget?: number;
  timeOfDay?: { from: number; to: number };
  prefer?: "fast" | "cheap" | "sure";
};

const AC_CLASSES: ClassCode[] = ["1A", "2A", "3A", "3E", "CC", "EC"];

export function confirmScore(a: Availability): number {
  if (a.kind === "AVL") return 100;
  if (a.kind === "RAC") return a.chance ?? 90;
  if (a.kind === "WL") return a.chance ?? 30;
  return 0;
}

/** The class we'd suggest on this journey given the preferences. */
export function pickClass(j: Journey, quota: Quota, today: string, prefs: RankPrefs = {}): ClassPick | null {
  let classes = CLASS_ORDER.filter((c) => j.train.classes.includes(c));
  if (prefs.classes?.length) classes = classes.filter((c) => prefs.classes!.includes(c));
  if (prefs.ac === true) classes = classes.filter((c) => AC_CLASSES.includes(c));
  if (prefs.ac === false) classes = classes.filter((c) => !AC_CLASSES.includes(c));
  const opts = classes
    .map((cls) => {
      const avail = getAvailability(j.train, j.date, cls, quota, today);
      return { cls, avail, fare: fareFor(j.train, cls, j.km, quota).total, confirm: confirmScore(avail) };
    })
    .filter((o) => o.avail.bookable);
  if (!opts.length) return null;
  const withinBudget = prefs.budget ? opts.filter((o) => o.fare <= prefs.budget!) : opts;
  const pool = withinBudget.length ? withinBudget : opts;
  // prefer likely-to-confirm, then cheaper
  return pool.sort((a, b) => (b.confirm >= 70 ? 1 : 0) - (a.confirm >= 70 ? 1 : 0) || (prefs.prefer === "sure" ? b.confirm - a.confirm : a.fare - b.fare))[0];
}

function depComfort(min: number): number {
  const m = ((min % 1440) + 1440) % 1440;
  if (m < 300) return 0.2; // 00:00–05:00 is awkward
  if (m < 420) return 0.7;
  return 1;
}

export function rankJourneys(journeys: Journey[], quota: Quota, today: string, prefs: RankPrefs = {}): Ranked[] {
  const running = journeys.filter((j) => j.runsOnDate);
  if (!running.length) return [];
  const items = running.map((j) => ({ journey: j, pick: pickClass(j, quota, today, prefs) }));
  const durs = running.map((j) => j.duration);
  const fares = items.filter((i) => i.pick).map((i) => i.pick!.fare);
  const [dMin, dMax] = [Math.min(...durs), Math.max(...durs)];
  const [fMin, fMax] = fares.length ? [Math.min(...fares), Math.max(...fares)] : [0, 1];
  const w = prefs.prefer === "fast" ? [0.55, 0.15, 0.25] : prefs.prefer === "cheap" ? [0.15, 0.55, 0.25] : prefs.prefer === "sure" ? [0.15, 0.15, 0.65] : [0.32, 0.28, 0.32];

  const ranked: Ranked[] = items.map(({ journey: j, pick }) => {
    const speed = dMax === dMin ? 1 : 1 - (j.duration - dMin) / (dMax - dMin);
    const cheap = pick ? (fMax === fMin ? 1 : 1 - (pick.fare - fMin) / (fMax - fMin)) : 0;
    const sure = pick ? pick.confirm / 100 : 0;
    let score = 100 * (w[0] * speed + w[1] * cheap + w[2] * sure + 0.08 * depComfort(j.depMin));
    if (prefs.timeOfDay) {
      const m = j.depMin % 1440;
      if (m < prefs.timeOfDay.from || m >= prefs.timeOfDay.to) score -= 25;
    }
    if (!pick) score -= 60;
    return { journey: j, pick, score: Math.round(score), badges: [], why: "" };
  });

  ranked.sort((a, b) => b.score - a.score);
  const withPick = ranked.filter((r) => r.pick);
  if (withPick.length) {
    withPick[0].badges.push("best");
    const fastest = [...withPick].sort((a, b) => a.journey.duration - b.journey.duration)[0];
    fastest.badges.push("fastest");
    const likely = withPick.filter((r) => r.pick!.confirm >= 70);
    if (likely.length) [...likely].sort((a, b) => a.pick!.fare - b.pick!.fare)[0].badges.push("cheapest");
    const surest = [...withPick].sort((a, b) => b.pick!.confirm - a.pick!.confirm || a.pick!.fare - b.pick!.fare)[0];
    if (!surest.badges.length) surest.badges.push("surest");
  }
  for (const r of ranked) r.why = explain(r, dMin);
  return ranked;
}

function explain(r: Ranked, dMin: number): string {
  if (!r.pick) return "No bookable class matches your preferences on this train.";
  const parts: string[] = [];
  if (r.journey.duration - dMin <= 30) parts.push("one of the fastest");
  parts.push(r.pick.avail.kind === "AVL" ? `${r.pick.cls} has seats now` : `${r.pick.cls} ${r.pick.avail.label} with a ${r.pick.confirm}% chance`);
  parts.push(`₹${r.pick.fare.toLocaleString("en-IN")}`);
  return parts.join(" · ");
}
