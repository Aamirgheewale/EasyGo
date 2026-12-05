import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { CoachStrip } from "@/components/CoachStrip";
import { RunDays, TypeChip } from "@/components/TrainBits";
import { fmtDuration, fmtTime } from "@/lib/dates";
import { fareFor, formatINR } from "@/lib/fare";
import { getStation } from "@/lib/stations";
import { CLASS_INFO, CLASS_ORDER, TRAINS, getTrain, trainDuration } from "@/lib/trains";

export function generateStaticParams() {
  return TRAINS.map((t) => ({ number: t.number }));
}

export async function generateMetadata({ params }: PageProps<"/train/[number]">): Promise<Metadata> {
  const t = getTrain((await params).number);
  return { title: t ? `${t.number} ${t.name} · Schedule & route` : "Train not found" };
}

export default async function TrainPage({ params }: PageProps<"/train/[number]">) {
  const train = getTrain((await params).number);
  if (!train) notFound();
  const A = getStation(train.from)!;
  const B = getStation(train.to)!;
  const total = train.stops[train.stops.length - 1].km;

  return (
    <>
      <PageHero title={`${train.number} ${train.name}`} subtitle={`${A.name} → ${B.name} · ${total} km · ${fmtDuration(trainDuration(train))}`}>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="rounded-lg bg-white px-2 py-1">
            <RunDays train={train} />
          </span>
          <TypeChip train={train} />
          {train.pantry && (
            <span className="chip bg-white/15 text-white">
              <Icon name="food" className="h-3.5 w-3.5" /> Pantry car
            </span>
          )}
        </div>
      </PageHero>
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="font-semibold">Timetable</h2>
              <Link href={`/trains/live-status?train=${train.number}`} className="btn-ghost py-1.5">
                <Icon name="live" className="h-4 w-4" /> Live status
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">#</th>
                    <th className="py-2.5 font-medium">Station</th>
                    <th className="py-2.5 font-medium">Arrives</th>
                    <th className="py-2.5 font-medium">Departs</th>
                    <th className="py-2.5 font-medium">Halt</th>
                    <th className="py-2.5 font-medium">Day</th>
                    <th className="py-2.5 font-medium">PF</th>
                    <th className="px-5 py-2.5 text-right font-medium">km</th>
                  </tr>
                </thead>
                <tbody>
                  {train.stops.map((s, i) => {
                    const st = getStation(s.code)!;
                    return (
                      <tr key={s.code} className="border-t border-slate-100">
                        <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                        <td className="py-3">
                          <Link href={`/trains/station-status?station=${s.code}`} className="font-medium hover:text-brand-700">
                            {st.name}
                          </Link>
                          <span className="block text-xs text-slate-400">{st.code}</span>
                        </td>
                        <td className="py-3">{s.arr === null ? <span className="text-slate-400">Source</span> : fmtTime(s.arr)}</td>
                        <td className="py-3">{s.dep === null ? <span className="text-slate-400">Destination</span> : fmtTime(s.dep)}</td>
                        <td className="py-3 text-slate-500">{s.halt ? `${s.halt}m` : "–"}</td>
                        <td className="py-3">{s.day}</td>
                        <td className="py-3">{s.platform}</td>
                        <td className="px-5 py-3 text-right">{s.km}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card p-5">
              <h2 className="font-semibold">Classes &amp; full-route fare</h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {CLASS_ORDER.filter((c) => train.classes.includes(c)).map((c) => (
                  <li key={c} className="flex justify-between py-2.5">
                    <span>
                      <span className="font-semibold">{c}</span> <span className="text-slate-500">{CLASS_INFO[c].name}</span>
                    </span>
                    <span className="font-medium">{formatINR(fareFor(train, c, total).total)}</span>
                  </li>
                ))}
              </ul>
              <Link href={`/trains/search?from=${train.from}&to=${train.to}`} className="btn-primary mt-4 w-full">
                Check availability
              </Link>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Coach order</h2>
                <Link href={`/trains/coach-position?train=${train.number}`} className="text-xs font-semibold text-brand-700">
                  Details →
                </Link>
              </div>
              <div className="mt-3">
                <CoachStrip train={train} small />
              </div>
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
