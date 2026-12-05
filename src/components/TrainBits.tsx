import Link from "next/link";
import { chanceLabel, type Availability } from "@/lib/availability";
import { DAY_LETTERS } from "@/lib/dates";
import { formatINR } from "@/lib/fare";
import type { ClassCode, Train } from "@/lib/trains";
import { TYPE_INFO } from "@/lib/trains";
import { CLASS_GUIDE } from "@/lib/ai/classGuide";

export function availTone(a: Availability) {
  switch (a.kind) {
    case "AVL":
      return a.count <= 25 ? "text-amber-600" : "text-emerald-600";
    case "RAC":
      return "text-amber-600";
    case "WL":
      return "text-orange-600";
    case "REGRET":
      return "text-red-600";
    default:
      return "text-slate-400";
  }
}

export function availBg(a: Availability) {
  switch (a.kind) {
    case "AVL":
      return a.count <= 25 ? "bg-amber-50 ring-amber-200" : "bg-emerald-50 ring-emerald-200";
    case "RAC":
      return "bg-amber-50 ring-amber-200";
    case "WL":
      return "bg-orange-50 ring-orange-200";
    case "REGRET":
      return "bg-red-50 ring-red-100";
    default:
      return "bg-slate-50 ring-slate-200";
  }
}

export function ChanceText({ a }: { a: Availability }) {
  const c = chanceLabel(a.chance);
  if (!c) return a.note ? <span className="text-[11px] text-slate-500">{a.note}</span> : null;
  const tone = c.tone === "good" ? "text-emerald-700" : c.tone === "ok" ? "text-amber-700" : "text-red-600";
  return <span className={`text-[11px] font-medium ${tone}`}>{c.text}</span>;
}

export function ClassTile({
  cls,
  fare,
  avail,
  href,
  selected,
}: {
  cls: ClassCode;
  fare: number;
  avail: Availability;
  href?: string;
  selected?: boolean;
}) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold" title={CLASS_GUIDE[cls].plain}>
          {cls}
        </span>
        <span className="text-sm font-semibold text-slate-700">{formatINR(fare)}</span>
      </span>
      <span className="block text-[10px] font-medium uppercase tracking-wide text-slate-500">{CLASS_GUIDE[cls].tagline}</span>
      <span className={`mt-1 block text-[15px] font-bold ${availTone(avail)}`}>{avail.label}</span>
      <span className="block min-h-4 leading-4">
        <ChanceText a={avail} />
      </span>
    </>
  );
  const cls_ = `block min-w-36 rounded-xl px-3 py-2.5 text-left ring-1 transition ${availBg(avail)} ${selected ? "ring-2 ring-brand-500" : ""}`;
  if (href && avail.bookable)
    return (
      <Link href={href} className={`${cls_} hover:-translate-y-0.5 hover:shadow-md`}>
        {body}
      </Link>
    );
  return <div className={`${cls_} opacity-80`}>{body}</div>;
}

export function RunDays({ train, highlight }: { train: Train; highlight?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 font-mono text-[11px]">
      {DAY_LETTERS.map((d, i) => (
        <span
          key={i}
          className={`grid h-4 w-4 place-items-center rounded ${
            train.runDays[i] ? (i === highlight ? "bg-brand-600 text-white" : "font-bold text-brand-700") : "text-slate-300"
          }`}
        >
          {d}
        </span>
      ))}
    </span>
  );
}

export function TypeChip({ train }: { train: Train }) {
  const info = TYPE_INFO[train.type];
  const premium = info.premium;
  return (
    <span className={`chip ${premium ? "bg-sun-50 text-amber-800 ring-1 ring-amber-200" : "bg-slate-100 text-slate-600"}`}>{info.category}</span>
  );
}

export function TrainTitle({ train, className = "" }: { train: Train; className?: string }) {
  return (
    <Link href={`/train/${train.number}`} className={`font-bold hover:text-brand-700 ${className}`}>
      <span className="text-brand-700">{train.number}</span> {train.name}
    </Link>
  );
}
