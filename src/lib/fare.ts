import type { ClassCode, Train } from "./trains";
import { CLASS_INFO, TYPE_INFO } from "./trains";

export type Quota = "GN" | "TQ" | "LD" | "SS";

export const QUOTAS: { code: Quota; name: string }[] = [
  { code: "GN", name: "General" },
  { code: "TQ", name: "Tatkal" },
  { code: "LD", name: "Ladies" },
  { code: "SS", name: "Lower Berth / Senior" },
];

// Approximate per-km rates, minimum chargeable distance and fixed charges.
const RATE: Record<ClassCode, { perKm: number; minKm: number; reservation: number; superfast: number }> = {
  "2S": { perKm: 0.32, minKm: 50, reservation: 15, superfast: 15 },
  SL: { perKm: 0.56, minKm: 200, reservation: 20, superfast: 30 },
  CC: { perKm: 1.25, minKm: 150, reservation: 40, superfast: 45 },
  "3E": { perKm: 1.35, minKm: 300, reservation: 40, superfast: 45 },
  "3A": { perKm: 1.48, minKm: 300, reservation: 40, superfast: 45 },
  "2A": { perKm: 2.12, minKm: 300, reservation: 50, superfast: 45 },
  EC: { perKm: 2.55, minKm: 150, reservation: 60, superfast: 75 },
  "1A": { perKm: 3.6, minKm: 300, reservation: 60, superfast: 75 },
};

const TATKAL: Record<ClassCode, { pct: number; min: number; max: number }> = {
  "2S": { pct: 0.1, min: 10, max: 15 },
  SL: { pct: 0.3, min: 100, max: 200 },
  CC: { pct: 0.3, min: 125, max: 225 },
  "3E": { pct: 0.3, min: 300, max: 400 },
  "3A": { pct: 0.3, min: 300, max: 400 },
  "2A": { pct: 0.3, min: 400, max: 500 },
  EC: { pct: 0.3, min: 400, max: 500 },
  "1A": { pct: 0.3, min: 400, max: 500 },
};

export type FareBreakdown = {
  base: number;
  reservation: number;
  superfast: number;
  catering: number;
  tatkal: number;
  gst: number;
  total: number;
};

export function fareFor(train: Train, cls: ClassCode, km: number, quota: Quota = "GN"): FareBreakdown {
  const r = RATE[cls];
  const dist = Math.max(km, r.minKm);
  // taper for long distances
  const effKm = dist <= 1000 ? dist : 1000 + (dist - 1000) * 0.85;
  let base = Math.round(effKm * r.perKm);
  const premium = TYPE_INFO[train.type].premium;
  if (premium) base = Math.round(base * 1.2);
  const catering = premium ? Math.round(Math.min(450, 0.15 * effKm + 80) * (cls === "1A" || cls === "EC" ? 1.4 : 1)) : 0;
  let tatkal = 0;
  if (quota === "TQ") {
    const t = TATKAL[cls];
    tatkal = Math.round(Math.min(t.max, Math.max(t.min, base * t.pct)));
  }
  const superfast = train.superfast ? r.superfast : 0;
  const pre = base + r.reservation + superfast + catering + tatkal;
  const gst = CLASS_INFO[cls].ac ? Math.round(pre * 0.05) : 0;
  return { base, reservation: r.reservation, superfast, catering, tatkal, gst, total: pre + gst };
}

export function formatINR(n: number): string {
  const r = Math.round(n * 100) / 100;
  return "₹" + r.toLocaleString("en-IN", { maximumFractionDigits: Number.isInteger(r) ? 0 : 2, minimumFractionDigits: Number.isInteger(r) ? 0 : 2 });
}

/** Cancellation charge per passenger for a confirmed ticket. */
export function cancellationCharge(cls: ClassCode, fare: number, hoursToDeparture: number): number {
  const flat: Record<ClassCode, number> = { "1A": 240, EC: 240, "2A": 200, "3A": 180, "3E": 180, CC: 180, SL: 120, "2S": 60 };
  if (hoursToDeparture > 48) return flat[cls];
  if (hoursToDeparture > 12) return Math.max(flat[cls], Math.round(fare * 0.25));
  if (hoursToDeparture > 4) return Math.max(flat[cls], Math.round(fare * 0.5));
  return fare; // no refund after chart preparation
}
