import type { Layout } from "@/lib/ai/classGuide";

const TONE: Record<string, string> = {
  LB: "bg-emerald-100 text-emerald-800 ring-emerald-300",
  MB: "bg-amber-100 text-amber-800 ring-amber-300",
  UB: "bg-sky-100 text-sky-800 ring-sky-300",
  SL: "bg-violet-100 text-violet-800 ring-violet-300",
  SM: "bg-rose-100 text-rose-800 ring-rose-300",
  SU: "bg-fuchsia-100 text-fuchsia-800 ring-fuchsia-300",
  W: "bg-sky-100 text-sky-800 ring-sky-300",
  M: "bg-amber-100 text-amber-800 ring-amber-300",
  A: "bg-emerald-100 text-emerald-800 ring-emerald-300",
};

function B({ n, t, wide }: { n: number; t: string; wide?: boolean }) {
  return (
    <span className={`grid h-9 place-items-center rounded-md text-[10px] font-bold ring-1 ${wide ? "w-20" : "w-11"} ${TONE[t] ?? "bg-slate-100"}`} title={t}>
      <span className="leading-none">{n}</span>
      <span className="leading-none opacity-70">{t}</span>
    </span>
  );
}

function Aisle({ vertical = true }: { vertical?: boolean }) {
  return <span className={`${vertical ? "w-6" : "h-4"} self-stretch rounded bg-[repeating-linear-gradient(45deg,#e2e8f0_0_4px,transparent_4px_8px)]`} aria-label="aisle" />;
}

/** Top-down sketch of one section of a coach, numbered like a real ticket. */
export function BerthLayout({ layout }: { layout: Layout }) {
  if (layout === "berth8" || layout === "berth8e" || layout === "berth6") {
    const side = layout === "berth8e" ? ["SL", "SM", "SU"] : ["SL", "SU"];
    const tiers = layout === "berth6" ? ["LB", "UB"] : ["LB", "MB", "UB"];
    const per = tiers.length * 2 + side.length;
    return (
      <div className="space-y-2">
        {[0, 1].map((bay) => {
          const base = bay * per;
          return (
            <div key={bay} className="flex items-stretch gap-2 rounded-xl bg-white p-2 ring-1 ring-slate-200">
              <div className="flex gap-1">
                <div className="flex flex-col gap-1">
                  {tiers.map((t, i) => (
                    <B key={t} n={base + i + 1} t={t} wide />
                  ))}
                </div>
                <div className="grid w-6 place-items-center text-[9px] uppercase text-slate-400 [writing-mode:vertical-rl]">window ⇄</div>
                <div className="flex flex-col gap-1">
                  {tiers.map((t, i) => (
                    <B key={t} n={base + tiers.length + i + 1} t={t} wide />
                  ))}
                </div>
              </div>
              <Aisle />
              <div className="flex flex-col justify-center gap-1">
                {side.map((t, i) => (
                  <B key={t} n={base + tiers.length * 2 + i + 1} t={t} />
                ))}
              </div>
            </div>
          );
        })}
        <p className="text-[11px] text-slate-500">Each bay: {tiers.length === 2 ? "2" : "3"} berths stacked on each side, plus side berths along the aisle.</p>
      </div>
    );
  }
  if (layout === "cabin") {
    return (
      <div className="space-y-2">
        <div className="flex gap-2">
          {[
            ["Cabin A", 4],
            ["Coupe B", 2],
          ].map(([name, size], c) => (
            <div key={c} className="flex-1 rounded-xl bg-white p-2 ring-1 ring-slate-200">
              <p className="mb-1 text-[10px] font-semibold text-slate-500">{name} · lockable door</p>
              <div className="flex gap-1">
                {Array.from({ length: Number(size) / 2 }, (_, k) => (
                  <div key={k} className="flex flex-col gap-1">
                    <B n={c * 4 + k * 2 + 2} t="UB" wide />
                    <B n={c * 4 + k * 2 + 1} t="LB" wide />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">Private cabins (4 berths) and coupes (2 berths) off a side corridor.</p>
      </div>
    );
  }
  const rows = 3;
  const pattern = layout === "chair5" ? [["W", "M", "A"], ["A", "W"]] : layout === "chair4" ? [["W", "A"], ["A", "W"]] : [["W", "M", "A"], ["A", "M", "W"]];
  const per = pattern[0].length + pattern[1].length;
  return (
    <div className="space-y-2">
      <div className="space-y-1 rounded-xl bg-white p-2 ring-1 ring-slate-200">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex items-center gap-1">
            {pattern[0].map((t, i) => (
              <B key={i} n={r * per + i + 1} t={t} />
            ))}
            <Aisle />
            {pattern[1].map((t, i) => (
              <B key={i} n={r * per + pattern[0].length + i + 1} t={t} />
            ))}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500">
        Rows of {pattern[0].length} + {pattern[1].length} seats. W = window, M = middle, A = aisle.
      </p>
    </div>
  );
}
