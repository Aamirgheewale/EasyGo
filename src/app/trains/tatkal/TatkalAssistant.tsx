"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { StationInput } from "@/components/StationInput";
import { CLASS_GUIDE } from "@/lib/ai/classGuide";
import {
  KIT_SECONDS,
  MANUAL_SECONDS,
  clearKit,
  planB,
  predictTatkal,
  saveKit,
  tatkalAvailabilityAt,
  tatkalOpensAt,
  tatkalOptions,
  type PlanB,
  type TatkalKit,
  type TatkalOption,
} from "@/lib/ai/tatkal";
import { BERTH_NAMES, berthPreferences } from "@/lib/coaches";
import { createBooking, saveBooking, type Gender, type PassengerInput } from "@/lib/bookings";
import { addDays, clockMs, fmtDate, fmtTime } from "@/lib/dates";
import { fareFor, formatINR } from "@/lib/fare";
import { notifyBookingsChanged, useNowSec, useTatkalKit, useToday } from "@/lib/hooks";
import { seeded } from "@/lib/rng";
import { getStation } from "@/lib/stations";
import { TRAINS, getTrain, type ClassCode, type Train } from "@/lib/trains";

type Tab = "plan" | "kit" | "practice";

function pct(n: number) {
  return n >= 75 ? "text-emerald-700" : n >= 40 ? "text-amber-700" : "text-red-600";
}
function bar(n: number) {
  return n >= 75 ? "bg-emerald-500" : n >= 40 ? "bg-amber-500" : "bg-red-500";
}
function hms(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
}

export function TatkalAssistant() {
  const sp = useSearchParams();
  const today = useToday();
  const kit = useTatkalKit();
  const [tab, setTab] = useState<Tab>("plan");
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");

  if (!today || kit === undefined) return <div className="card h-96 animate-pulse" />;
  const f = from || kit?.from || "";
  const t = to || kit?.to || "";
  const date = addDays(today, 1);
  const kitReady = !!kit && kit.passengers.length > 0 && !!kit.trainNumber;

  const tabs: [Tab, string, string][] = [
    ["plan", "Plan & predict", "search"],
    ["kit", "Tatkal kit", "ticket"],
    ["practice", "Practice the rush", "bolt"],
  ];

  return (
    <div>
      <div className="card flex gap-1 p-1.5">
        {tabs.map(([id, label, icon], i) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${tab === id ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${tab === id ? "bg-white/20" : "bg-slate-100"}`}>{i + 1}</span>
            <Icon name={icon} className="hidden h-4 w-4 sm:block" />
            {label}
            {id === "kit" && kitReady && <span className="chip bg-emerald-100 px-1.5 py-0 text-emerald-800">Ready</span>}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {tab === "plan" && <Plan from={f} to={t} setFrom={setFrom} setTo={setTo} date={date} kit={kit} onSaved={() => setTab("kit")} />}
        {tab === "kit" && <KitPanel kit={kit} date={date} today={today} onPlan={() => setTab("plan")} />}
        {tab === "practice" && <Practice kit={kit} date={date} />}
      </div>
    </div>
  );
}

// ---- 1. plan & predict -----------------------------------------------------

function Plan({
  from,
  to,
  setFrom,
  setTo,
  date,
  kit,
  onSaved,
}: {
  from: string;
  to: string;
  setFrom: (c: string) => void;
  setTo: (c: string) => void;
  date: string;
  kit: TatkalKit | null;
  onSaved: () => void;
}) {
  const options = from && to && from !== to ? tatkalOptions(from, to, date) : [];
  const everyday = options.filter((o) => o.cls !== "1A" && o.cls !== "EC");
  const best = everyday[0] ?? options[0];
  const backup = everyday.find((o) => best && o.journey.train.number !== best.journey.train.number);
  const trains = [...new Map(options.map((o) => [o.journey.train.number, o.journey])).values()].sort((a, b) => a.depMin - b.depMin);

  function save(o: TatkalOption) {
    saveKit({
      from: o.journey.fromStop.code,
      to: o.journey.toStop.code,
      trainNumber: o.journey.train.number,
      cls: o.cls,
      passengers: kit?.passengers ?? [],
      email: kit?.email ?? "",
      phone: kit?.phone ?? "",
      payment: kit?.payment ?? "upi",
    });
    onSaved();
  }

  return (
    <div className="space-y-5">
      <div className="card grid gap-3 p-5 md:grid-cols-[1fr_1fr_1fr] md:items-end">
        <div className="rounded-xl border border-slate-200 px-4 py-2.5">
          <StationInput label="From" value={from} onChange={setFrom} />
        </div>
        <div className="rounded-xl border border-slate-200 px-4 py-2.5">
          <StationInput label="To" value={to} onChange={setTo} />
        </div>
        <div className="rounded-xl bg-sun-50 px-4 py-3 text-sm ring-1 ring-amber-200">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-700">Journey date (Tatkal)</p>
          <p className="font-semibold">{fmtDate(date)}</p>
          <p className="text-xs text-amber-800">Opens today: 10:00 AM (AC) · 11:00 AM (SL)</p>
        </div>
      </div>

      {!options.length && (
        <div className="card p-8 text-center text-sm text-slate-500">
          {from && to ? "No trains run on this route tomorrow." : "Choose a route to see which train and class gives you the best Tatkal odds."}
        </div>
      )}

      {best && (
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 bg-gradient-to-r from-ink to-brand-800 px-5 py-3 text-sm font-semibold text-white">
            <Icon name="bolt" className="h-4 w-4 text-sun" /> Assistant&apos;s strategy
            <span className="chip ml-auto bg-white/10 font-normal text-white">simulated prediction</span>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {[
              ["Try this first", best],
              ["Backup if it fails", backup],
            ].map(([label, o]) =>
              o ? (
                <div key={label as string} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label as string}</p>
                  <p className="mt-1 font-semibold">
                    <span className="font-mono">{(o as TatkalOption).cls}</span> on {(o as TatkalOption).journey.train.number} {(o as TatkalOption).journey.train.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Departs {fmtTime((o as TatkalOption).journey.depMin)} · {formatINR(fareFor((o as TatkalOption).journey.train, (o as TatkalOption).cls, (o as TatkalOption).journey.km, "TQ").total)} Tatkal fare
                  </p>
                  <p className="mt-2 text-sm">
                    <span className={`font-bold ${pct((o as TatkalOption).prediction.withKit)}`}>{(o as TatkalOption).prediction.withKit}%</span> with a saved kit ·{" "}
                    <span className={pct((o as TatkalOption).prediction.manual)}>{(o as TatkalOption).prediction.manual}%</span> typing manually
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{(o as TatkalOption).prediction.tip}</p>
                  <button className="btn-primary mt-3 py-2" onClick={() => save(o as TatkalOption)}>
                    Save to my Tatkal kit
                  </button>
                </div>
              ) : null,
            )}
          </div>
        </div>
      )}

      {trains.map((j) => (
        <div key={j.train.number} className="card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold">
              <span className="text-brand-700">{j.train.number}</span> {j.train.name}
            </p>
            <p className="text-sm text-slate-500">
              {j.fromStop.code} {fmtTime(j.depMin)} → {j.toStop.code} {fmtTime(j.arrMin)}
            </p>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {options
              .filter((o) => o.journey.train.number === j.train.number)
              .map((o) => (
                <div key={o.cls} className="rounded-xl p-3 ring-1 ring-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold">{o.cls}</span>
                    <span className="text-[11px] text-slate-500">{o.prediction.demand} demand</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${bar(o.prediction.withKit)}`} style={{ width: `${o.prediction.withKit}%` }} />
                  </div>
                  <p className="mt-1 text-xs">
                    <b className={pct(o.prediction.withKit)}>{o.prediction.withKit}%</b> with kit · <span className={pct(o.prediction.manual)}>{o.prediction.manual}%</span> manual
                  </p>
                  <p className="text-[11px] text-slate-500">{o.prediction.sellout === null ? "Rarely sells out" : `Gone in ~${o.prediction.sellout < 120 ? `${o.prediction.sellout}s` : `${Math.round(o.prediction.sellout / 60)} min`}`}</p>
                  <button className="mt-2 text-xs font-semibold text-brand-700 hover:underline" onClick={() => save(o)}>
                    Save to kit →
                  </button>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---- 2. kit & one-tap booking --------------------------------------------

type PaxDraft = { name: string; age: string; gender: Gender | ""; pref: string };

function KitPanel({ kit, date, today, onPlan }: { kit: TatkalKit | null; date: string; today: string; onPlan: () => void }) {
  const router = useRouter();
  const nowSec = useNowSec();
  const train = getTrain(kit?.trainNumber);
  const [pax, setPax] = useState<PaxDraft[]>(
    kit?.passengers.length ? kit.passengers.map((p) => ({ name: p.name, age: String(p.age), gender: p.gender, pref: p.pref ?? "" })) : [{ name: "", age: "", gender: "", pref: "" }],
  );
  const [email, setEmail] = useState(kit?.email ?? "");
  const [phone, setPhone] = useState(kit?.phone ?? "");
  const [payment, setPayment] = useState<TatkalKit["payment"]>(kit?.payment ?? "upi");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [demoOpenAt, setDemoOpenAt] = useState<number | null>(null);
  const [fail, setFail] = useState<{ label: string; plan: PlanB } | null>(null);

  if (!kit || !train) {
    return (
      <div className="card p-10 text-center">
        <Icon name="ticket" className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 font-semibold">Your Tatkal kit is empty</p>
        <p className="mt-1 text-sm text-slate-500">Pick a train and class in step 1 first.</p>
        <button className="btn-primary mt-4" onClick={onPlan}>
          Go to Plan &amp; predict
        </button>
      </div>
    );
  }

  const cls = kit.cls;
  const openSec = tatkalOpensAt(date, cls) * 60;
  const effectiveOpen = demoOpenAt ?? openSec;
  const isOpen = nowSec !== null && nowSec >= effectiveOpen;
  const prediction = predictTatkal(train, cls, date);
  const kitComplete = kit.passengers.length > 0 && !!kit.email && !!kit.phone;

  function validate(): PassengerInput[] | null {
    const errs: string[] = [];
    const list: PassengerInput[] = [];
    pax.forEach((p, i) => {
      const age = Number(p.age);
      if (!/^[A-Za-z][A-Za-z .']{2,31}$/.test(p.name.trim())) errs.push(`Traveller ${i + 1}: enter a name of 3 to 32 letters`);
      if (!Number.isInteger(age) || age < 5 || age > 120) errs.push(`Traveller ${i + 1}: age must be 5 to 120`);
      if (!p.gender) errs.push(`Traveller ${i + 1}: choose a gender`);
      list.push({ name: p.name.trim(), age, gender: (p.gender || "M") as Gender, pref: p.pref || null });
    });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.push("Enter a valid email");
    if (!/^[6-9]\d{9}$/.test(phone.trim())) errs.push("Enter a 10-digit mobile number");
    setErrors(errs);
    return errs.length ? null : list;
  }

  function save() {
    const passengers = validate();
    if (!passengers) return;
    saveKit({ ...kit!, passengers, email: email.trim(), phone: phone.trim(), payment });
    setSaved(true);
  }

  function book() {
    if (nowSec === null) return;
    const secondsAfterOpen = nowSec - effectiveOpen + 8; // ~8 s to submit with a saved kit
    const avail = tatkalAvailabilityAt(train!, cls, date, secondsAfterOpen);
    const result = avail.bookable
      ? createBooking({
          train: train!,
          from: kit!.from,
          to: kit!.to,
          date,
          cls,
          quota: "TQ",
          passengers: kit!.passengers,
          contact: { email: kit!.email, phone: kit!.phone },
          extras: { flexCancel: false, insurance: true },
          avail,
        })
      : { error: avail.label };
    if ("error" in result) {
      setFail({ label: `Too late: ${result.error}. You tried ${Math.round(secondsAfterOpen / 60)} min after opening and the quota was gone.`, plan: planB(kit!.from, kit!.to, date, today, { train: train!.number, cls }, secondsAfterOpen / 60) });
      return;
    }
    saveBooking(result);
    notifyBookingsChanged();
    if (result.passengers[0].bookingStatus.startsWith("CNF")) router.push(`/trains/ticket?pnr=${result.pnr}&new=1`);
    else {
      setFail({
        label: `Booked, but waitlisted (${result.passengers[0].bookingStatus}). Seats sold out before you got in. PNR ${result.pnr} is saved in My Trips.`,
        plan: planB(kit!.from, kit!.to, date, today, { train: train!.number, cls }, secondsAfterOpen / 60),
      });
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Saved choice</p>
              <p className="mt-1 font-semibold">
                <span className="text-brand-700">{train.number}</span> {train.name}
              </p>
              <p className="text-sm text-slate-500">
                {getStation(kit.from)?.name} → {getStation(kit.to)?.name} · {fmtDate(date)} · <b className="text-ink">{cls}</b> {CLASS_GUIDE[cls].name}
              </p>
            </div>
            <button className="text-sm font-semibold text-brand-700" onClick={onPlan}>
              Change
            </button>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Travellers (max 4)</h2>
          <div className="mt-3 space-y-3">
            {pax.map((p, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[2fr_70px_1fr_1fr_auto]">
                <input className="field" placeholder="Full name" value={p.name} maxLength={32} onChange={(e) => setPax((l) => l.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                <input className="field" placeholder="Age" inputMode="numeric" maxLength={3} value={p.age} onChange={(e) => setPax((l) => l.map((x, k) => (k === i ? { ...x, age: e.target.value.replace(/\D/g, "") } : x)))} />
                <select className="field" value={p.gender} onChange={(e) => setPax((l) => l.map((x, k) => (k === i ? { ...x, gender: e.target.value as Gender } : x)))}>
                  <option value="">Gender</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="T">Transgender</option>
                </select>
                <select className="field" value={p.pref} onChange={(e) => setPax((l) => l.map((x, k) => (k === i ? { ...x, pref: e.target.value } : x)))}>
                  <option value="">Any berth</option>
                  {berthPreferences(cls).map((b) => (
                    <option key={b} value={b}>
                      {BERTH_NAMES[b]}
                    </option>
                  ))}
                </select>
                <button className="px-2 text-sm text-red-600 disabled:opacity-30" disabled={pax.length === 1} onClick={() => setPax((l) => l.filter((_, k) => k !== i))} aria-label="Remove traveller">
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          {pax.length < 4 && (
            <button className="btn-ghost mt-3 py-1.5" onClick={() => setPax((l) => [...l, { name: "", age: "", gender: "", pref: "" }])}>
              + Add traveller
            </button>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input className="field" type="email" placeholder="Email for the ticket" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="field" inputMode="numeric" placeholder="10-digit mobile" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
            <select className="field" value={payment} onChange={(e) => setPayment(e.target.value as TatkalKit["payment"])}>
              <option value="upi">Pay with UPI (fastest)</option>
              <option value="card">Card</option>
              <option value="nb">Net banking</option>
            </select>
          </div>
          {errors.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {errors.map((e) => (
                <li key={e}>• {e}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex items-center gap-3">
            <button className="btn-primary" onClick={save}>
              Save kit
            </button>
            {saved && <span className="text-sm font-medium text-emerald-700">✓ Saved in this browser</span>}
            <button className="ml-auto text-xs text-slate-500 hover:text-red-600" onClick={() => clearKit()}>
              Clear kit
            </button>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card sticky top-20 overflow-hidden">
          <div className="bg-gradient-to-br from-brand-800 to-brand-600 p-5 text-white">
            <p className="text-xs uppercase tracking-wide text-brand-100">{CLASS_GUIDE[cls].ac ? "AC" : "Sleeper"} Tatkal window</p>
            {nowSec === null ? (
              <p className="mt-1 text-3xl font-extrabold">--:--:--</p>
            ) : isOpen ? (
              <p className="mt-1 text-3xl font-extrabold text-sun">OPEN NOW</p>
            ) : (
              <>
                <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums">{hms(effectiveOpen - nowSec)}</p>
                <p className="text-xs text-brand-100">until {fmtTime(Math.floor(openSec / 60))} on {fmtDate(addDays(date, -1))}</p>
              </>
            )}
          </div>
          <div className="space-y-3 p-5 text-sm">
            <p>
              Your odds on this choice: <b className={pct(prediction.withKit)}>{prediction.withKit}%</b> with the kit (vs{" "}
              <span className={pct(prediction.manual)}>{prediction.manual}%</span> typing manually).
            </p>
            <p className="text-xs text-slate-500">{prediction.tip}</p>
            <button className="btn-sun w-full py-3 text-base" disabled={!isOpen || !kitComplete} onClick={book}>
              <Icon name="bolt" className="h-4 w-4" /> {isOpen ? "Book now (one tap)" : "Book button unlocks at opening"}
            </button>
            {!kitComplete && <p className="text-xs text-red-600">Save travellers, email and mobile first.</p>}
            <button
              className="w-full text-xs font-semibold text-brand-700 hover:underline"
              onClick={() => {
                setDemoOpenAt(nowSec);
                setFail(null);
              }}
            >
              Demo: simulate a fresh window opening right now
            </button>
            <p className="text-[11px] text-slate-400">Demo only. Bookings are simulated and no payment is taken.</p>
          </div>
        </div>
        {fail && <PlanBBox title={fail.label} plan={fail.plan} />}
      </aside>
    </div>
  );
}

function PlanBBox({ title, plan }: { title: string; plan: PlanB }) {
  return (
    <div className="card overflow-hidden ring-2 ring-amber-300">
      <div className="bg-amber-50 p-4 text-sm text-amber-900">{title}</div>
      <div className="space-y-3 p-4 text-sm">
        <p className="font-semibold">Plan B from the assistant</p>
        {plan.tatkal.map((o) => (
          <Link
            key={o.journey.train.number + o.cls}
            href={`/trains/book?train=${o.journey.train.number}&from=${o.journey.fromStop.code}&to=${o.journey.toStop.code}&date=${o.journey.date}&class=${o.cls}&quota=TQ`}
            className="block rounded-lg bg-slate-50 p-2.5 hover:bg-brand-50"
          >
            Tatkal <b>{o.cls}</b> on {o.journey.train.number} · <span className={pct(o.prediction.withKit)}>{o.prediction.withKit}% odds</span>
          </Link>
        ))}
        {plan.general.map((r) => (
          <Link
            key={"g" + r.journey.train.number}
            href={`/trains/book?train=${r.journey.train.number}&from=${r.journey.fromStop.code}&to=${r.journey.toStop.code}&date=${r.journey.date}&class=${r.pick!.cls}`}
            className="block rounded-lg bg-slate-50 p-2.5 hover:bg-brand-50"
          >
            General quota <b>{r.pick!.cls}</b> on {r.journey.train.number}: {r.pick!.avail.label} ({r.pick!.confirm}% chance)
          </Link>
        ))}
        {!plan.tatkal.length && !plan.general.length && <p className="text-slate-500">No good alternatives tomorrow. Try a nearby station or the day after.</p>}
      </div>
    </div>
  );
}

// ---- 3. practice mode ------------------------------------------------------

type Phase = "idle" | "countdown" | "pick" | "pax" | "pay" | "done";

function practiceTarget(kit: TatkalKit | null, round: number): { train: Train; cls: ClassCode } {
  const kt = getTrain(kit?.trainNumber);
  if (kt && kit) return { train: kt, cls: kit.cls };
  const r = seeded(`practice|${round}`);
  const pool = TRAINS.filter((t) => t.classes.includes("SL") || t.classes.includes("3A"));
  const train = r.pick(pool);
  return { train, cls: train.classes.includes("3A") ? "3A" : "SL" };
}

function Practice({ kit, date }: { kit: TatkalKit | null; date: string }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [startMs, setStartMs] = useState(0);
  const [penalty, setPenalty] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [usedKit, setUsedKit] = useState(false);
  const [wrong, setWrong] = useState(false);

  const { train, cls } = practiceTarget(round === 0 ? kit : null, round);
  const r = seeded(`choices|${round}|${train.number}`);
  const others = TRAINS.filter((t) => t.number !== train.number);
  const choices = [train, r.pick(others), r.pick(others), r.pick(others)].sort(() => r.next() - 0.5);
  const prediction = predictTatkal(train, cls, date);

  function start() {
    setPhase("countdown");
    setCount(3);
    setPenalty(0);
    setName("");
    setAge("");
    setUsedKit(false);
    setWrong(false);
    [2, 1].forEach((n, i) => setTimeout(() => setCount(n), (i + 1) * 1000));
    setTimeout(() => {
      setStartMs(clockMs());
      setPhase("pick");
    }, 3000);
  }

  function finish() {
    const secs = (clockMs() - startMs) / 1000 + penalty;
    setElapsed(secs);
    setBest((b) => (b === null ? secs : Math.min(b, secs)));
    setPhase("done");
  }

  const outcome = phase === "done" ? tatkalAvailabilityAt(train, cls, date, elapsed) : null;
  const hasKitPax = !!kit?.passengers.length;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-ink to-brand-800 px-5 py-4 text-white">
        <Icon name="bolt" className="h-5 w-5 text-sun" />
        <div>
          <p className="font-semibold">Tatkal rush simulator</p>
          <p className="text-xs text-slate-300">
            Target: {train.number} {train.name} · <b>{cls}</b> · seats last ~{prediction.sellout ?? "600+"}s
          </p>
        </div>
        {best !== null && <span className="chip ml-auto bg-white/10 text-white">Best time {best.toFixed(1)}s</span>}
      </div>

      <div className="grid min-h-72 place-items-center p-6">
        {phase === "idle" && (
          <div className="max-w-md text-center">
            <p className="text-sm text-slate-600">
              When the clock hits zero, book as fast as you can: pick the train, add travellers, pay. We&apos;ll compare your time with how fast seats sell out.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {hasKitPax ? "Your saved kit will let you skip typing." : `Tip: without a kit, people take about ${MANUAL_SECONDS}s. With one, about ${KIT_SECONDS}s.`}
            </p>
            <button className="btn-sun mt-5 px-8 py-3 text-base" onClick={start}>
              Start practice
            </button>
          </div>
        )}

        {phase === "countdown" && (
          <div className="text-center">
            <p className="text-sm text-slate-500">Window opens in</p>
            <p className="text-7xl font-extrabold text-brand-700 tabular-nums">{count}</p>
          </div>
        )}

        {phase === "pick" && (
          <div className="w-full max-w-lg">
            <p className="text-center text-sm font-semibold">Step 1/3: tap your train ({train.number})</p>
            <div className="mt-4 grid gap-2">
              {choices.map((c, i) => (
                <button
                  key={c.number + i}
                  className="rounded-xl bg-white px-4 py-3 text-left text-sm ring-1 ring-slate-200 hover:ring-brand-400"
                  onClick={() => {
                    if (c.number === train.number) setPhase("pax");
                    else {
                      setPenalty((p) => p + 3);
                      setWrong(true);
                    }
                  }}
                >
                  <b className="text-brand-700">{c.number}</b> {c.name}
                </button>
              ))}
            </div>
            {wrong && <p className="mt-2 text-center text-xs text-red-600">Wrong train: +3 seconds</p>}
          </div>
        )}

        {phase === "pax" && (
          <div className="w-full max-w-md text-center">
            <p className="text-sm font-semibold">Step 2/3: add travellers</p>
            {hasKitPax && (
              <button
                className="btn-primary mt-4 w-full py-3"
                onClick={() => {
                  setUsedKit(true);
                  setPhase("pay");
                }}
              >
                ⚡ Use saved travellers from kit ({kit!.passengers.length})
              </button>
            )}
            <p className="mt-4 text-xs text-slate-500">{hasKitPax ? "…or type one in:" : "Type traveller details:"}</p>
            <div className="mt-2 grid grid-cols-[1fr_80px] gap-2">
              <input className="field" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} autoFocus={!hasKitPax} />
              <input className="field" placeholder="Age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))} />
            </div>
            <button className="btn-ghost mt-3 w-full" disabled={name.trim().length < 3 || !age} onClick={() => setPhase("pay")}>
              Continue
            </button>
          </div>
        )}

        {phase === "pay" && (
          <div className="w-full max-w-sm text-center">
            <p className="text-sm font-semibold">Step 3/3: pay</p>
            <button className="btn-sun mt-4 w-full py-4 text-lg" onClick={finish}>
              Pay with {kit?.payment === "card" ? "card" : kit?.payment === "nb" ? "net banking" : "UPI"}
            </button>
          </div>
        )}

        {phase === "done" && outcome && (
          <div className="max-w-lg text-center">
            <p className="text-sm text-slate-500">You finished in</p>
            <p className="text-5xl font-extrabold tabular-nums">{elapsed.toFixed(1)}s</p>
            <p className={`mt-3 text-lg font-bold ${outcome.kind === "AVL" ? "text-emerald-600" : "text-red-600"}`}>
              {outcome.kind === "AVL" ? `✓ Confirmed! (${outcome.label} left)` : `✗ Missed it: ${outcome.label}`}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {prediction.sellout === null
                ? "This train/class rarely sells out, so you had plenty of time."
                : `Seats on this train/class last about ${prediction.sellout}s.`}{" "}
              {!usedKit && "Using a saved Tatkal kit skips typing and usually saves 15–30 seconds."}
              {penalty > 0 && ` Wrong clicks cost you ${penalty}s.`}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button className="btn-sun" onClick={start}>
                Try again
              </button>
              <button
                className="btn-ghost"
                onClick={() => {
                  setRound((n) => n + 1);
                  setPhase("idle");
                }}
              >
                New train
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
