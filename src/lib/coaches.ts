import { seeded } from "./rng";
import type { ClassCode, Train } from "./trains";
import { CLASS_INFO } from "./trains";

export type Coach = { label: string; kind: ClassCode | "ENG" | "SLR" | "GEN" | "PC" | "EOG" };

const COUNT: Record<ClassCode, [number, number]> = {
  "1A": [1, 1],
  "2A": [2, 3],
  "3A": [4, 7],
  "3E": [2, 4],
  SL: [6, 9],
  CC: [6, 12],
  EC: [1, 2],
  "2S": [3, 5],
};

export function coachCount(train: Train, cls: ClassCode): number {
  const r = seeded(`coaches|${train.number.slice(0, 4)}|${cls}`);
  const [a, b] = COUNT[cls];
  return r.int(a, b);
}

/** Coach order from the engine, as displayed on a platform. */
export function composition(train: Train): Coach[] {
  const chairOnly = train.classes.every((c) => c === "CC" || c === "EC" || c === "2S");
  const coaches: Coach[] = [];
  const isVB = train.type === "VB" || train.type === "VBS";
  if (!isVB) coaches.push({ label: "ENG", kind: "ENG" });
  coaches.push({ label: isVB ? "DTC" : chairOnly ? "EOG" : "SLR", kind: isVB ? "EOG" : chairOnly ? "EOG" : "SLR" });
  if (!chairOnly && !train.classes.every((c) => CLASS_INFO[c].ac)) coaches.push({ label: "GEN", kind: "GEN" }, { label: "GEN", kind: "GEN" });

  const order: ClassCode[] = ["2S", "SL", "3E", "3A", "2A", "1A", "CC", "EC"];
  for (const cls of order) {
    if (!train.classes.includes(cls)) continue;
    const n = coachCount(train, cls);
    for (let i = 1; i <= n; i++) coaches.push({ label: `${CLASS_INFO[cls].prefix}${i}`, kind: cls });
    if (cls === "3A" && train.pantry) coaches.push({ label: "PC", kind: "PC" });
  }
  if (!chairOnly && !train.classes.every((c) => CLASS_INFO[c].ac)) coaches.push({ label: "GEN", kind: "GEN" });
  coaches.push({ label: isVB ? "DTC" : chairOnly ? "EOG" : "SLR", kind: isVB ? "EOG" : chairOnly ? "EOG" : "SLR" });
  return coaches;
}

/** Whether the coach order is reversed at a given station (engine at the other end). */
export function reversedAt(train: Train, stationCode: string): boolean {
  return seeded(`rev|${train.number}|${stationCode}`).chance(0.3);
}

const BERTHS_8 = ["LB", "MB", "UB", "LB", "MB", "UB", "SL", "SU"];
const BERTHS_6 = ["LB", "UB", "LB", "UB", "SL", "SU"];
const BERTHS_1A = ["LB", "UB"];
const SEATS_CHAIR = ["WS", "MS", "AS", "AS", "MS", "WS"];

export function berthType(cls: ClassCode, seat: number): string {
  if (cls === "SL" || cls === "3A" || cls === "3E") return BERTHS_8[(seat - 1) % 8];
  if (cls === "2A") return BERTHS_6[(seat - 1) % 6];
  if (cls === "1A") return BERTHS_1A[(seat - 1) % 2];
  return SEATS_CHAIR[(seat - 1) % 6];
}

export const BERTH_NAMES: Record<string, string> = {
  LB: "Lower",
  MB: "Middle",
  UB: "Upper",
  SL: "Side Lower",
  SU: "Side Upper",
  WS: "Window",
  MS: "Middle",
  AS: "Aisle",
};

export function berthPreferences(cls: ClassCode): string[] {
  if (cls === "SL" || cls === "3A" || cls === "3E") return ["LB", "MB", "UB", "SL", "SU"];
  if (cls === "2A") return ["LB", "UB", "SL", "SU"];
  if (cls === "1A") return ["LB", "UB"];
  return ["WS", "AS"];
}
