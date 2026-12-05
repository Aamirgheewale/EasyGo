"use client";

import { useSyncExternalStore } from "react";
import { nowMin, todayISO } from "./dates";
import { loadBookings, type Booking } from "./bookings";

const noop = () => () => {};

/** Today's date (IST). null during server render, so pages never bake a date in at build time. */
export function useToday(): string | null {
  return useSyncExternalStore(noop, todayISO, () => null);
}

function subscribeMinute(cb: () => void) {
  const id = setInterval(cb, 20000);
  return () => clearInterval(id);
}

/** Current IST minute, updated every ~20 s. null during server render. */
export function useNowMin(): number | null {
  return useSyncExternalStore(subscribeMinute, nowMin, () => null);
}

// ---- bookings from localStorage -------------------------------------------

const listeners = new Set<() => void>();
let cache: { raw: string | null; list: Booking[] } = { raw: null, list: [] };

function subscribeBookings(cb: () => void) {
  listeners.add(cb);
  const onStorage = () => cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function bookingsSnapshot(): Booking[] {
  const raw = window.localStorage.getItem("easygo.bookings.v1");
  if (raw !== cache.raw) cache = { raw, list: loadBookings() };
  return cache.list;
}

const EMPTY: Booking[] = [];

export function useBookings(): Booking[] | null {
  const list = useSyncExternalStore(subscribeBookings, bookingsSnapshot, () => EMPTY);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  return hydrated ? list : null;
}

export function notifyBookingsChanged() {
  listeners.forEach((l) => l());
}
