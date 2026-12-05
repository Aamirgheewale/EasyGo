"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ChanceText, availTone } from "@/components/TrainBits";
import { getAvailability } from "@/lib/availability";
import { BERTH_NAMES, berthPreferences } from "@/lib/coaches";
import { createBooking, FLEX_PER_PAX, INSURANCE_PER_PAX, saveBooking, type Gender, type PassengerInput } from "@/lib/bookings";
import { addDays, fmtDate, fmtDuration, fmtTime, isISODate } from "@/lib/dates";
import { QUOTAS, fareFor, formatINR, type Quota } from "@/lib/fare";
import { notifyBookingsChanged, useToday } from "@/lib/hooks";
import { journeyOn } from "@/lib/search";
import { getStation } from "@/lib/stations";
import { CLASS_INFO, getTrain, type ClassCode } from "@/lib/trains";

type PaxDraft = { name: string; age: string; gender: Gender | ""; pref: string };
const emptyPax = (): PaxDraft => ({ name: "", age: "", gender: "", pref: "" });

export function BookingFlow() {
  const sp = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const train = getTrain(sp.get("train"));
  const cls = sp.get("class") as ClassCode | null;
  const quota = (sp.get("quota") as Quota | null) ?? "GN";
  const date = sp.get("date");
  const j = train && isISODate(date) ? journeyOn(train, sp.get("from") ?? "", sp.get("to") ?? "", date) : null;

  const [step, setStep] = useState<1 | 2>(1);
  const [pax, setPax] = useState<PaxDraft[]>([emptyPax()]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [flex, setFlex] = useState(false);
  const [insurance, setInsurance] = useState(true);
  const [method, setMethod] = useState("upi");
  const [errors, setErrors] = useState<string[]>([]);
  const [paying, setPaying] = useState(false);

  if (!today) return null;
  if (!train || !j || !cls || !train.classes.includes(cls) || !QUOTAS.some((q) => q.code === quota)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="font-semibold">We couldn&apos;t find that journey.</p>
        <Link href="/" className="btn-primary mt-4">
          Search trains
        </Link>
      </div>
    );
  }

  const avail = getAvailability(train, j.date, cls, quota, today);
  const fare = fareFor(train, cls, j.km, quota);
  const maxPax = quota === "TQ" ? 4 : 6;
  const n = pax.length;
  const insuranceTotal = insurance ? Math.round(INSURANCE_PER_PAX * n * 100) / 100 : 0;
  const flexTotal = flex ? FLEX_PER_PAX * n : 0;
  const total = fare.total * n + insuranceTotal + flexTotal;
  const A = getStation(j.fromStop.code)!;
  const B = getStation(j.toStop.code)!;
  const prefs = berthPreferences(cls);

  function update(i: number, patch: Partial<PaxDraft>) {
    setPax((list) => list.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  }

  function validate(): string[] {
    const errs: string[] = [];
    pax.forEach((p, i) => {
      const label = `Traveller ${i + 1}`;
      if (!/^[A-Za-z][A-Za-z .']{2,31}$/.test(p.name.trim())) errs.push(`${label}: enter a name of 3 to 32 letters`);
      const age = Number(p.age);
      if (!Number.isInteger(age) || age < 5 || age > 120) errs.push(`${label}: age must be 5 to 120 (children under 5 travel free without a berth)`);
      if (!p.gender) errs.push(`${label}: choose a gender`);
    });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.push("Enter a valid email for your ticket");
    if (!/^[6-9]\d{9}$/.test(phone.trim())) errs.push("Enter a 10-digit Indian mobile number");
    return errs;
  }

  function next() {
    const errs = validate();
    setErrors(errs);
    if (!errs.length) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function pay() {
    setPaying(true);
    const passengers: PassengerInput[] = pax.map((p) => ({ name: p.name.trim(), age: Number(p.age), gender: p.gender as Gender, pref: p.pref || null }));
    const result = createBooking({
      train: train!,
      from: j!.fromStop.code,
      to: j!.toStop.code,
      date: j!.date,
      cls: cls!,
      quota,
      passengers,
      contact: { email: email.trim(), phone: phone.trim() },
      extras: { flexCancel: flex, insurance },
    });
    if ("error" in result) {
      setErrors([result.error]);
      setPaying(false);
      return;
    }
    setTimeout(() => {
      saveBooking(result);
      notifyBookingsChanged();
      router.push(`/trains/ticket?pnr=${result.pnr}&new=1`);
    }, 900);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Steps step={step} />
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* journey summary */}
          <section className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                <span className="text-brand-700">{train.number}</span> {train.name}
              </p>
              <span className="chip bg-brand-50 text-brand-700">
                {CLASS_INFO[cls].name} · {QUOTAS.find((q) => q.code === quota)?.name}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                <p className="text-2xl font-bold">{fmtTime(j.depMin)}</p>
                <p className="text-sm font-medium">{A.name}</p>
                <p className="text-xs text-slate-500">{fmtDate(j.date)}</p>
              </div>
              <p className="text-center text-xs text-slate-500">
                {fmtDuration(j.duration)}
                <br />
                {j.km} km
              </p>
              <div className="text-right">
                <p className="text-2xl font-bold">{fmtTime(j.arrMin)}</p>
                <p className="text-sm font-medium">{B.name}</p>
                <p className="text-xs text-slate-500">{fmtDate(addDays(j.date, Math.floor(j.arrMin / 1440)))}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
              <span className={`font-bold ${availTone(avail)}`}>{avail.label}</span>
              <ChanceText a={avail} />
              {!avail.bookable && <span className="text-red-600">This class can&apos;t be booked right now.</span>}
            </div>
          </section>

          {step === 1 && (
            <>
              <section className="card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Travellers</h2>
                  <span className="text-xs text-slate-500">
                    {n} of {maxPax} max
                  </span>
                </div>
                <div className="mt-4 space-y-4">
                  {pax.map((p, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-semibold">Traveller {i + 1}</span>
                        {n > 1 && (
                          <button className="text-xs font-medium text-red-600" onClick={() => setPax((l) => l.filter((_, k) => k !== i))}>
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-[2fr_80px_1fr_1fr]">
                        <div>
                          <label className="label">Full name</label>
                          <input className="field" value={p.name} maxLength={32} onChange={(e) => update(i, { name: e.target.value })} placeholder="As on ID proof" />
                        </div>
                        <div>
                          <label className="label">Age</label>
                          <input className="field" inputMode="numeric" value={p.age} maxLength={3} onChange={(e) => update(i, { age: e.target.value.replace(/\D/g, "") })} />
                        </div>
                        <div>
                          <label className="label">Gender</label>
                          <select className="field" value={p.gender} onChange={(e) => update(i, { gender: e.target.value as Gender })}>
                            <option value="">Select</option>
                            <option value="M">Male</option>
                            <option value="F">Female</option>
                            <option value="T">Transgender</option>
                          </select>
                        </div>
                        <div>
                          <label className="label">{["CC", "EC", "2S"].includes(cls) ? "Seat" : "Berth"}</label>
                          <select className="field" value={p.pref} onChange={(e) => update(i, { pref: e.target.value })}>
                            <option value="">No preference</option>
                            {prefs.map((b) => (
                              <option key={b} value={b}>
                                {BERTH_NAMES[b]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {n < maxPax && (
                  <button className="btn-ghost mt-4" onClick={() => setPax((l) => [...l, emptyPax()])}>
                    + Add traveller
                  </button>
                )}
              </section>

              <section className="card p-5">
                <h2 className="font-semibold">Where should we send your ticket?</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Email</label>
                    <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                  </div>
                  <div>
                    <label className="label">Mobile number</label>
                    <div className="flex">
                      <span className="grid place-items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">+91</span>
                      <input className="field rounded-l-none" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
                    </div>
                  </div>
                </div>
              </section>

              <section className="card space-y-3 p-5">
                <h2 className="font-semibold">Add-ons</h2>
                <AddOn checked={flex} onChange={setFlex} title={`EasyGo Flex · ${formatINR(FLEX_PER_PAX)} per traveller`} icon="shield">
                  Cancel any time before chart preparation and get the full fare back. If your waitlisted ticket doesn&apos;t confirm, you also get a
                  travel voucher.
                </AddOn>
                <AddOn checked={insurance} onChange={setInsurance} title={`Travel insurance · ₹${INSURANCE_PER_PAX} per traveller`} icon="check">
                  Cover for accidents during the journey. (Demo only: no real policy is issued.)
                </AddOn>
              </section>

              <Errors errors={errors} />
              <button className="btn-primary w-full py-3.5 text-base" disabled={!avail.bookable} onClick={next}>
                Continue to review
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <section className="card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Review travellers</h2>
                  <button className="text-sm font-medium text-brand-700" onClick={() => setStep(1)}>
                    Edit
                  </button>
                </div>
                <ul className="mt-3 divide-y divide-slate-100 text-sm">
                  {pax.map((p, i) => (
                    <li key={i} className="flex justify-between py-2">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-slate-500">
                        {p.age} · {p.gender} {p.pref && `· ${BERTH_NAMES[p.pref]}`}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">
                  Ticket to {email} · +91 {phone}
                </p>
              </section>

              <section className="card p-5">
                <h2 className="font-semibold">Payment method</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {[
                    ["upi", "UPI"],
                    ["card", "Credit / Debit card"],
                    ["nb", "Net banking"],
                  ].map(([id, label]) => (
                    <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ring-1 ${method === id ? "bg-brand-50 ring-brand-500" : "ring-slate-200"}`}>
                      <input type="radio" className="accent-brand-600" checked={method === id} onChange={() => setMethod(id)} />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-sun-50 p-3 text-xs text-amber-900">
                  <Icon name="info" className="h-4 w-4 shrink-0" />
                  This is a demo payment. No card or bank details are collected and no money is charged.
                </p>
              </section>

              <Errors errors={errors} />
              <button className="btn-sun w-full py-3.5 text-base" disabled={paying || !avail.bookable} onClick={pay}>
                {paying ? "Processing…" : `Pay ${formatINR(total)} (demo)`}
              </button>
            </>
          )}
        </div>

        <aside>
          <div className="card sticky top-20 p-5">
            <h2 className="font-semibold">Fare summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k={`Base fare × ${n}`} v={fare.base * n} />
              <Row k="Reservation charge" v={fare.reservation * n} />
              {fare.superfast > 0 && <Row k="Superfast charge" v={fare.superfast * n} />}
              {fare.catering > 0 && <Row k="Catering" v={fare.catering * n} />}
              {fare.tatkal > 0 && <Row k="Tatkal charge" v={fare.tatkal * n} />}
              {fare.gst > 0 && <Row k="GST" v={fare.gst * n} />}
              {flex && <Row k="EasyGo Flex" v={flexTotal} />}
              {insurance && <Row k="Travel insurance" v={insuranceTotal} decimals />}
              <Row k="Convenience fee" v={0} />
            </dl>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-extrabold">{formatINR(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Steps({ step }: { step: 1 | 2 }) {
  const items = ["Travellers", "Review & pay", "Ticket"];
  return (
    <ol className="flex items-center gap-2 text-sm">
      {items.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${i + 1 <= step ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"}`}>{i + 1}</span>
          <span className={i + 1 === step ? "font-semibold" : "text-slate-500"}>{s}</span>
          {i < items.length - 1 && <span className="mx-1 h-px w-8 bg-slate-300" />}
        </li>
      ))}
    </ol>
  );
}

function Row({ k, v, decimals }: { k: string; v: number; decimals?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-600">{k}</dt>
      <dd className="font-medium">{decimals ? `₹${v.toFixed(2)}` : formatINR(v)}</dd>
    </div>
  );
}

function AddOn({ checked, onChange, title, icon, children }: { checked: boolean; onChange: (v: boolean) => void; title: string; icon: string; children: React.ReactNode }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-xl p-4 ring-1 transition ${checked ? "bg-brand-50 ring-brand-400" : "ring-slate-200"}`}>
      <input type="checkbox" className="mt-1 accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Icon name={icon} className="h-4 w-4 text-brand-600" /> {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-slate-600">{children}</span>
      </span>
    </label>
  );
}

function Errors({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <ul className="space-y-1 rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-100">
      {errors.map((e) => (
        <li key={e}>• {e}</li>
      ))}
    </ul>
  );
}
