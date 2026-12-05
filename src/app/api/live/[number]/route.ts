import { NextResponse, type NextRequest } from "next/server";
import { addDays, isISODate, nowMin, todayISO } from "@/lib/dates";
import { liveStatus } from "@/lib/live";
import { getTrain } from "@/lib/trains";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/live/[number]">) {
  const train = getTrain((await ctx.params).number);
  if (!train) return NextResponse.json({ error: "Train not found" }, { status: 404 });
  const start = req.nextUrl.searchParams.get("start");
  const originDate = isISODate(start) ? start : todayISO();
  const s = liveStatus(train, originDate, nowMin());
  return NextResponse.json({
    train: train.number,
    originDate,
    previousDay: addDays(originDate, -1),
    phase: s.phase,
    runs: s.runs,
    atStation: s.atStation,
    lastStation: s.lastIndex >= 0 ? s.stops[s.lastIndex].stop.code : null,
    currentKm: s.currentKm,
    delayMin: s.delay,
    stops: s.stops.map((x) => ({ code: x.stop.code, platform: x.stop.platform, state: x.state, delayMin: x.delay, expArr: x.expArr, expDep: x.expDep })),
  });
}
