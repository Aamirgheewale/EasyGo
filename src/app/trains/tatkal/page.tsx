import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { PageBody, PageHero } from "@/components/PageHero";
import { SearchForm } from "@/components/SearchForm";

export const metadata: Metadata = { title: "Tatkal booking" };

const CHARGES: [string, string, string][] = [
  ["Second Sitting (2S)", "10% of base fare", "₹10 – ₹15"],
  ["Sleeper (SL)", "30% of base fare", "₹100 – ₹200"],
  ["AC Chair Car (CC)", "30% of base fare", "₹125 – ₹225"],
  ["AC 3 Tier / 3 Economy", "30% of base fare", "₹300 – ₹400"],
  ["AC 2 Tier (2A)", "30% of base fare", "₹400 – ₹500"],
  ["Executive Chair Car (EC)", "30% of base fare", "₹400 – ₹500"],
];

const TIPS = [
  "Save your travellers' details beforehand so the form takes seconds.",
  "Sign in a few minutes before the window opens. Seats can sell out in under a minute.",
  "UPI is usually the fastest way to pay.",
  "Tatkal tickets can't be refunded once confirmed, except in special cases.",
  "Up to 4 travellers per PNR in Tatkal quota.",
];

export default function TatkalPage() {
  return (
    <>
      <PageHero title="Tatkal Booking" subtitle="A last-minute quota that opens the day before the journey. Search with Tatkal quota below." />
      <PageBody>
        <SearchForm quota="TQ" />
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <Icon name="clock" className="h-5 w-5 text-brand-600" /> Booking windows
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-brand-50 p-4">
                <p className="text-xs font-medium uppercase text-brand-700">AC classes</p>
                <p className="mt-1 text-2xl font-extrabold">10:00 AM</p>
                <p className="text-xs text-slate-500">one day before travel</p>
              </div>
              <div className="rounded-xl bg-sun-50 p-4">
                <p className="text-xs font-medium uppercase text-amber-700">Sleeper &amp; 2S</p>
                <p className="mt-1 text-2xl font-extrabold">11:00 AM</p>
                <p className="text-xs text-slate-500">one day before travel</p>
              </div>
            </div>
            <h3 className="mt-6 text-sm font-semibold">Quick tips</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-600">
              {TIPS.map((t) => (
                <li key={t} className="flex gap-2">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <h2 className="px-6 pt-6 font-semibold">Tatkal charges</h2>
            <table className="mt-4 w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Class</th>
                  <th className="py-2.5 font-medium">Charge</th>
                  <th className="px-6 py-2.5 font-medium">Min – Max</th>
                </tr>
              </thead>
              <tbody>
                {CHARGES.map(([c, r, m]) => (
                  <tr key={c} className="border-t border-slate-100">
                    <td className="px-6 py-3 font-medium">{c}</td>
                    <td className="py-3 text-slate-600">{r}</td>
                    <td className="px-6 py-3">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageBody>
    </>
  );
}
