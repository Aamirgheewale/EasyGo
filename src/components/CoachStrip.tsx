import { composition, type Coach } from "@/lib/coaches";
import type { Train } from "@/lib/trains";

const COLORS: Record<string, string> = {
  ENG: "bg-slate-700 text-white",
  SLR: "bg-slate-300 text-slate-700",
  EOG: "bg-slate-300 text-slate-700",
  GEN: "bg-amber-100 text-amber-800",
  PC: "bg-rose-100 text-rose-700",
  SL: "bg-sky-100 text-sky-800",
  "2S": "bg-sky-50 text-sky-700",
  "3A": "bg-brand-100 text-brand-800",
  "3E": "bg-teal-50 text-teal-700",
  "2A": "bg-violet-100 text-violet-800",
  "1A": "bg-sun-50 text-amber-800 ring-1 ring-amber-300",
  CC: "bg-brand-100 text-brand-800",
  EC: "bg-violet-100 text-violet-800",
};

export function CoachStrip({ train, reversed = false, highlight, small = false }: { train: Train; reversed?: boolean; highlight?: string; small?: boolean }) {
  let coaches: Coach[] = composition(train);
  if (reversed) coaches = [...coaches].reverse();
  return (
    <div className={`flex ${small ? "flex-wrap gap-1" : "gap-1.5 overflow-x-auto pb-2"}`}>
      {coaches.map((c, i) => {
        const hit = highlight && c.label.toUpperCase() === highlight.toUpperCase();
        return (
          <div key={i} className="flex shrink-0 flex-col items-center">
            {!small && <span className="mb-1 text-[10px] text-slate-400">{i + 1}</span>}
            <span
              className={`grid place-items-center rounded-md font-mono font-bold ${small ? "h-7 min-w-9 px-1 text-[10px]" : "h-12 min-w-14 px-2 text-xs"} ${
                COLORS[c.kind] ?? "bg-slate-100"
              } ${hit ? "scale-110 ring-2 ring-red-500" : ""}`}
              title={c.kind}
            >
              {c.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
