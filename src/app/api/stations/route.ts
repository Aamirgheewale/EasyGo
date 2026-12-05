import { NextResponse, type NextRequest } from "next/server";
import { STATIONS, searchStations } from "@/lib/stations";

export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q");
  return NextResponse.json({ stations: q ? searchStations(q, 20) : STATIONS });
}
