import { NextResponse, type NextRequest } from "next/server";
import { getAvailability } from "@/lib/availability";
import { addDays, isISODate, todayISO } from "@/lib/dates";
import { QUOTAS, fareFor, type Quota } from "@/lib/fare";
import { searchJourneys } from "@/lib/search";
import { getStation } from "@/lib/stations";

export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const from = (sp.get("from") ?? "").toUpperCase();
  const to = (sp.get("to") ?? "").toUpperCase();
  const today = todayISO();
  const date = isISODate(sp.get("date")) ? sp.get("date")! : addDays(today, 1);
  const quota = (QUOTAS.some((q) => q.code === sp.get("quota")) ? sp.get("quota") : "GN") as Quota;
  if (!getStation(from) || !getStation(to)) return NextResponse.json({ error: "Unknown station code" }, { status: 400 });

  const trains = searchJourneys(from, to, date).map((j) => ({
    number: j.train.number,
    name: j.train.name,
    type: j.train.type,
    from: j.fromStop.code,
    to: j.toStop.code,
    departure: j.depMin,
    arrival: j.arrMin,
    durationMin: j.duration,
    km: j.km,
    runsOnDate: j.runsOnDate,
    classes: j.train.classes.map((c) => ({
      class: c,
      fare: fareFor(j.train, c, j.km, quota).total,
      availability: getAvailability(j.train, date, c, quota, today),
    })),
  }));
  return NextResponse.json({ from, to, date, quota, trains });
}
