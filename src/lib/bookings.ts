// Booking model, mock seat allocation and PNR status. Bookings made in the
// app are stored in the browser (localStorage); any other 10-digit PNR gets a
// deterministic demo ticket so the PNR page always has something to show.

import { getAvailability, type Availability } from "./availability";
import { addDays, dayStartMin, todayISO } from "./dates";
import { berthType, coachCount } from "./coaches";
import { fareFor, type FareBreakdown, type Quota } from "./fare";
import { seeded } from "./rng";
import { journeyOn } from "./search";
import type { ClassCode, Train } from "./trains";
import { CLASS_INFO, TRAINS, getTrain } from "./trains";

export type Gender = "M" | "F" | "T";

export type PassengerInput = { name: string; age: number; gender: Gender; pref: string | null };

export type Passenger = PassengerInput & {
  bookingStatus: string;
  currentStatus: string;
};

export type Booking = {
  pnr: string;
  trainNumber: string;
  trainName: string;
  from: string;
  to: string;
  boardingDate: string;
  originDate: string;
  depMin: number;
  arrMin: number;
  km: number;
  cls: ClassCode;
  quota: Quota;
  passengers: Passenger[];
  contact: { email: string; phone: string };
  farePerPax: FareBreakdown;
  extras: { flexCancel: boolean; insurance: boolean };
  convenienceFee: number;
  total: number;
  createdAt: number;
  status: "BOOKED" | "CANCELLED";
  refund?: number;
  cancelledAt?: number;
  demo?: boolean;
};

export const CONVENIENCE_FEE = 0; // EasyGo charges nothing extra in the demo
export const INSURANCE_PER_PAX = 0.45;
export const FLEX_PER_PAX = 59;

export function newPNR(): string {
  let s = String(2 + Math.floor(Math.random() * 7));
  for (let i = 0; i < 9; i++) s += Math.floor(Math.random() * 10);
  return s;
}

function allocate(pnr: string, train: Train, cls: ClassCode, avail: Availability, pax: PassengerInput[]): string[] {
  const r = seeded(`alloc|${pnr}`);
  if (avail.kind === "AVL") {
    const coach = `${CLASS_INFO[cls].prefix}${r.int(1, coachCount(train, cls))}`;
    const seats = CLASS_INFO[cls].seats;
    const taken = new Set<number>();
    let cursor = r.int(1, Math.max(1, seats - 10));
    return pax.map((p) => {
      const want = p.pref ?? (p.age >= 60 && ["SL", "3A", "3E", "2A", "1A"].includes(cls) ? "LB" : null);
      let seat = -1;
      for (let k = 0; k < seats && want; k++) {
        const s = ((cursor + k - 1) % seats) + 1;
        if (!taken.has(s) && berthType(cls, s) === want) {
          seat = s;
          break;
        }
      }
      if (seat < 0) {
        seat = cursor;
        while (taken.has(seat)) seat = (seat % seats) + 1;
      }
      taken.add(seat);
      cursor = (seat % seats) + 1;
      return `CNF/${coach}/${seat}/${berthType(cls, seat)}`;
    });
  }
  const tag = avail.kind === "RAC" ? "RAC" : avail.label.split(" ")[0];
  return pax.map((_, i) => `${tag} ${avail.count + i}`);
}

export function createBooking(args: {
  train: Train;
  from: string;
  to: string;
  date: string;
  cls: ClassCode;
  quota: Quota;
  passengers: PassengerInput[];
  contact: { email: string; phone: string };
  extras: { flexCancel: boolean; insurance: boolean };
  pnr?: string;
  /** Use this availability instead of the general one (e.g. a Tatkal rush). */
  avail?: Availability;
}): Booking | { error: string } {
  const j = journeyOn(args.train, args.from, args.to, args.date);
  if (!j) return { error: "This train does not run between these stations." };
  const avail = args.avail ?? getAvailability(args.train, args.date, args.cls, args.quota);
  if (!avail.bookable) return { error: `Booking not possible: ${avail.label}.` };
  const pnr = args.pnr ?? newPNR();
  const statuses = allocate(pnr, args.train, args.cls, avail, args.passengers);
  const fare = fareFor(args.train, args.cls, j.km, args.quota);
  const n = args.passengers.length;
  const total =
    fare.total * n +
    CONVENIENCE_FEE +
    (args.extras.insurance ? Math.round(INSURANCE_PER_PAX * n * 100) / 100 : 0) +
    (args.extras.flexCancel ? FLEX_PER_PAX * n : 0);
  return {
    pnr,
    trainNumber: args.train.number,
    trainName: args.train.name,
    from: j.fromStop.code,
    to: j.toStop.code,
    boardingDate: args.date,
    originDate: j.originDate,
    depMin: j.depMin,
    arrMin: j.arrMin,
    km: j.km,
    cls: args.cls,
    quota: args.quota,
    passengers: args.passengers.map((p, i) => ({ ...p, bookingStatus: statuses[i], currentStatus: statuses[i] })),
    contact: args.contact,
    farePerPax: fare,
    extras: args.extras,
    convenienceFee: CONVENIENCE_FEE,
    total: Math.round(total * 100) / 100,
    createdAt: Date.now(),
    status: "BOOKED",
  };
}

/** Minutes (IST-shifted epoch) at which the train leaves the boarding station. */
export function departureAt(b: Booking): number {
  return dayStartMin(b.boardingDate) + b.depMin;
}

export function chartPrepared(b: Booking, now: number): boolean {
  return now >= departureAt(b) - 240;
}

/** Recompute the current status of each passenger as time passes. */
export function withCurrentStatus(b: Booking, now: number): Booking {
  if (b.status === "CANCELLED") return { ...b, passengers: b.passengers.map((p) => ({ ...p, currentStatus: "CAN" })) };
  const train = getTrain(b.trainNumber);
  const created = Math.floor(b.createdAt / 60000) + 330;
  const dep = departureAt(b);
  const progress = Math.min(1, Math.max(0, (now - created) / Math.max(1, dep - 240 - created)));
  const chart = chartPrepared(b, now);
  const r = seeded(`fate|${b.pnr}`);
  const roll = r.next() * 100;
  const passengers = b.passengers.map((p, i) => {
    const [tag, numStr] = p.bookingStatus.split(" ");
    if (p.bookingStatus.startsWith("CNF")) return { ...p, currentStatus: p.bookingStatus };
    const n = Number(numStr);
    const chance = tag === "RAC" ? 92 : Math.max(5, 95 - n * 1.15);
    if (chart) {
      if (roll < chance && train) {
        const coach = `${CLASS_INFO[b.cls].prefix}${1 + ((n + i) % coachCount(train, b.cls))}`;
        const seat = 1 + ((n * 7 + i * 3) % CLASS_INFO[b.cls].seats);
        return { ...p, currentStatus: `CNF/${coach}/${seat}/${berthType(b.cls, seat)}` };
      }
      return { ...p, currentStatus: tag === "RAC" ? `RAC ${Math.max(1, Math.round(n / 3))}` : `${tag} ${Math.max(1, Math.round(n * 0.4))}` };
    }
    const cur = Math.max(1, Math.round(n * (1 - progress * 0.6)));
    return { ...p, currentStatus: `${tag} ${cur}` };
  });
  return { ...b, passengers };
}

/** Deterministic demo ticket for a PNR that was not booked in this browser. */
export function demoBooking(pnr: string): Booking | null {
  if (!/^\d{10}$/.test(pnr)) return null;
  const r = seeded(`pnr|${pnr}`);
  for (let attempt = 0; attempt < 20; attempt++) {
    const train = r.pick(TRAINS);
    const fi = r.int(0, train.stops.length - 2);
    const ti = r.int(fi + 1, train.stops.length - 1);
    const date = addDays(todayISO(), r.int(-1, 25));
    const cls = r.pick(train.classes);
    const j = journeyOn(train, train.stops[fi].code, train.stops[ti].code, date);
    if (!j || !j.runsOnDate) continue;
    const avail = getAvailability(train, date, cls, "GN");
    const usable: Availability = avail.bookable ? avail : { kind: "WL", count: r.int(3, 60), label: "WL", chance: 40, bookable: true };
    const pax: PassengerInput[] = Array.from({ length: r.int(1, 4) }, (_, i) => ({
      name: `Passenger ${i + 1}`,
      age: r.int(8, 70),
      gender: r.pick(["M", "F"] as const),
      pref: null,
    }));
    const statuses = allocate(pnr, train, cls, usable, pax);
    const fare = fareFor(train, cls, j.km, "GN");
    return {
      pnr,
      trainNumber: train.number,
      trainName: train.name,
      from: j.fromStop.code,
      to: j.toStop.code,
      boardingDate: date,
      originDate: j.originDate,
      depMin: j.depMin,
      arrMin: j.arrMin,
      km: j.km,
      cls,
      quota: "GN",
      passengers: pax.map((p, i) => ({ ...p, bookingStatus: statuses[i], currentStatus: statuses[i] })),
      contact: { email: "", phone: "" },
      farePerPax: fare,
      extras: { flexCancel: false, insurance: false },
      convenienceFee: 0,
      total: fare.total * pax.length,
      createdAt: Date.parse(addDays(date, -r.int(5, 40)) + "T06:30:00Z") - 330 * 60000,
      status: "BOOKED",
      demo: true,
    };
  }
  return null;
}

// ---- browser storage -------------------------------------------------------

const KEY = "easygo.bookings.v1";

export function loadBookings(): Booking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Booking[]) : [];
  } catch {
    return [];
  }
}

export function saveBooking(b: Booking) {
  const list = loadBookings().filter((x) => x.pnr !== b.pnr);
  list.unshift(b);
  window.localStorage.setItem(KEY, JSON.stringify(list));
}

export function findBooking(pnr: string): Booking | undefined {
  return loadBookings().find((b) => b.pnr === pnr);
}
