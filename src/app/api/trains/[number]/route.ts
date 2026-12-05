import { NextResponse } from "next/server";
import { composition } from "@/lib/coaches";
import { getTrain } from "@/lib/trains";

export async function GET(_req: Request, ctx: RouteContext<"/api/trains/[number]">) {
  const train = getTrain((await ctx.params).number);
  if (!train) return NextResponse.json({ error: "Train not found" }, { status: 404 });
  return NextResponse.json({ ...train, coaches: composition(train) });
}
