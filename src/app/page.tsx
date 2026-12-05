import Link from "next/link";
import { AskBar } from "@/components/AskBar";
import { Icon } from "@/components/Icon";
import { QuickLinks } from "@/components/QuickLinks";
import { SearchForm } from "@/components/SearchForm";
import { getStation } from "@/lib/stations";
import { POPULAR_ROUTES } from "@/lib/search";

const PERKS = [
  { icon: "shield", title: "Flexible cancellation", text: "Add EasyGo Flex and get your full fare back if plans change." },
  { icon: "rupee", title: "No hidden fees", text: "The price you see in results is the price you pay." },
  { icon: "sparkle", title: "Smart assistant", text: "Ask in plain English or Hinglish. Get the best train, class and Tatkal odds." },
  { icon: "headset", title: "Help any time", text: "Day or night, we're here if a trip goes wrong." },
];

const STEPS = [
  ["Search", "Pick where you're going and when. We show every train on the route, including nearby stations."],
  ["Compare", "Filter by class, quota and departure time. Each class shows seats, fare and confirmation chances."],
  ["Add travellers", "Enter passenger names, ages and berth preferences. Up to 6 per ticket, or 4 in Tatkal."],
  ["Pay & travel", "Pay and get your PNR instantly. Follow the train live on the day you travel."],
];

const RULES: [string, string][] = [
  ["Advance reservation period", "60 days, not counting the day of travel"],
  ["Tatkal (AC classes)", "Opens at 10:00 AM, one day before the journey"],
  ["Tatkal (Sleeper & 2S)", "Opens at 11:00 AM, one day before the journey"],
  ["Passengers per ticket", "6 in General quota, 4 in Tatkal"],
  ["First reservation chart", "About 4 hours before departure"],
  ["Children under 5", "Travel free without a berth"],
  ["Refunds after charting", "Only through a TDR request"],
];

const FAQ: [string, string][] = [
  [
    "Is EasyGo a real booking site?",
    "No. EasyGo is a study project. Timetables, seat availability and live positions are simulated, and payments are only a demo. Nothing you book here is a real ticket.",
  ],
  [
    "What does the confirmation chance mean?",
    "For waitlisted and RAC tickets we estimate how likely the ticket is to be confirmed by chart time. It depends on the waitlist number, the class and how many days are left before departure.",
  ],
  [
    "Why do I see trains from other stations?",
    "Big cities have several terminals. Mumbai, for example, has CSMT, Mumbai Central, Bandra Terminus and LTT. We include all of a city's stations so you don't miss a train.",
  ],
  [
    "When can I book Tatkal?",
    "Tatkal opens the day before the journey (counting from the train's origin station): 10 AM for AC classes and 11 AM for Sleeper and Second Sitting.",
  ],
  [
    "How are cancellation charges worked out?",
    "Cancel more than 48 hours before departure and you pay a small flat fee per passenger. The charge rises as departure gets closer, and confirmed tickets can't be refunded after the chart is prepared.",
  ],
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 pb-28 pt-12 text-white md:pt-16">
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-15" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden>
          <path d="M0 50 H400" stroke="white" strokeWidth="1.2" />
          <path d="M0 56 H400" stroke="white" strokeWidth="1.2" />
          {Array.from({ length: 40 }, (_, i) => (
            <path key={i} d={`M${i * 10 + 2} 48 v10`} stroke="white" strokeWidth="1.5" />
          ))}
        </svg>
        <div className="relative mx-auto max-w-6xl px-4">
          <p className="chip bg-white/15 text-white ring-1 ring-white/25">
            <Icon name="train" className="h-3.5 w-3.5" /> 270+ trains · 75+ stations
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Train travel, <span className="text-sun">made easy.</span>
          </h1>
          <p className="mt-3 max-w-xl text-brand-100">Search trains, check seats, see confirmation chances and follow your train live, all in one place.</p>
        </div>
      </section>

      <div className="relative mx-auto -mt-20 max-w-6xl px-4">
        <SearchForm />
        <AskBar />

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map((p) => (
            <div key={p.title} className="flex items-start gap-3 rounded-2xl bg-white/70 p-4 ring-1 ring-slate-200/70">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sun-50 text-amber-600">
                <Icon name={p.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{p.title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-500">{p.text}</span>
              </span>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-bold">Train tools</h2>
          <p className="mt-1 text-sm text-slate-500">Everything you need before and during your journey.</p>
          <div className="mt-5">
            <QuickLinks />
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-bold">Popular routes</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {POPULAR_ROUTES.map(([a, b]) => {
              const A = getStation(a)!;
              const B = getStation(b)!;
              return (
                <Link
                  key={a + b}
                  href={`/trains/search?from=${a}&to=${b}`}
                  className="group flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-slate-200 transition hover:ring-brand-300"
                >
                  <span>
                    <span className="font-semibold">{A.city}</span>
                    <span className="mx-1.5 text-slate-400">→</span>
                    <span className="font-semibold">{B.city}</span>
                    <span className="block text-xs text-slate-500">
                      {A.code} – {B.code}
                    </span>
                  </span>
                  <Icon name="chevron" className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-lg font-bold">How booking works</h2>
            <ol className="mt-5 space-y-5">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className="text-sm leading-6 text-slate-600">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card overflow-hidden">
            <h2 className="px-6 pt-6 text-lg font-bold">Booking rules at a glance</h2>
            <table className="mt-4 w-full text-sm">
              <tbody>
                {RULES.map(([k, v]) => (
                  <tr key={k} className="border-t border-slate-100">
                    <th className="w-1/2 px-6 py-3 text-left font-medium text-slate-600">{k}</th>
                    <td className="px-6 py-3">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-bold">Questions people ask</h2>
          <div className="mt-5 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {q}
                  <Icon name="chevron" className="h-4 w-4 text-slate-400 transition group-open:rotate-90" />
                </summary>
                <p className="mt-2 text-sm leading-6 text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
