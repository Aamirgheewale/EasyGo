import type { ReactNode } from "react";

export function PageHero({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 pb-24 pt-10 text-white">
      <svg className="pointer-events-none absolute -right-10 top-0 h-full w-1/2 opacity-10" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M0 ${20 + i * 9} C 60 ${5 + i * 9}, 120 ${40 + i * 9}, 200 ${15 + i * 9}`} stroke="white" fill="none" strokeWidth="0.6" />
        ))}
      </svg>
      <div className="relative mx-auto max-w-6xl px-4">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-brand-100">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="relative mx-auto -mt-16 max-w-6xl px-4">{children}</div>;
}
