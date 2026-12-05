import { NextResponse } from "next/server";
import { demoBooking, withCurrentStatus } from "@/lib/bookings";
import { nowMin } from "@/lib/dates";

// Bookings live in the user's browser, so the API can only answer with the
// generated sample ticket for a PNR.
export async function GET(_req: Request, ctx: RouteContext<"/api/pnr/[pnr]">) {
  const pnr = (await ctx.params).pnr;
  const b = demoBooking(pnr);
  if (!b) return NextResponse.json({ error: "A PNR has exactly 10 digits" }, { status: 400 });
  const ticket = withCurrentStatus(b, nowMin());
  return NextResponse.json({ ...ticket, contact: undefined });
}
