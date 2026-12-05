// All times in EasyGo are Indian Standard Time. Internally we use a "shifted"
// epoch where the UTC fields of a Date equal the IST wall clock, so server
// (UTC on Vercel) and browser give identical answers.

const IST_OFFSET_MIN = 330;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function istNow(): Date {
  return new Date(Date.now() + IST_OFFSET_MIN * 60000);
}

/** Minutes since epoch, in the IST-shifted frame. */
export function nowMin(): number {
  return Math.floor(istNow().getTime() / 60000);
}

export function todayISO(): string {
  return istNow().toISOString().slice(0, 10);
}

export function isISODate(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000);
}

export function weekday(iso: string): number {
  return new Date(iso + "T00:00:00Z").getUTCDay();
}

/** IST midnight of a date, in minutes (shifted frame). */
export function dayStartMin(iso: string): number {
  return Date.parse(iso + "T00:00:00Z") / 60000;
}

export function minToISO(min: number): string {
  return new Date(min * 60000).toISOString().slice(0, 10);
}

export function fmtTime(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function fmtDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return `${DAYS[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]}`;
}

export function fmtDateLong(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return `${fmtDate(iso)} ${d.getUTCFullYear()}`;
}

export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
export const DAY_NAMES = DAYS;

/** Wall-clock milliseconds (for timing user actions in event handlers). */
export function clockMs(): number {
  return Date.now();
}
