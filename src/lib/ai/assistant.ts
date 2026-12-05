// "Ask EasyGo": turns a parsed message into a reply with text, train cards,
// links and follow-up suggestions. Keeps a little context so follow-ups like
// "cheaper?" or "what about Sunday" work. Pure logic, runs in the browser.

import { demoBooking, loadBookings, withCurrentStatus } from "../bookings";
import { addDays, fmtDate, fmtDuration, fmtTime } from "../dates";
import { fareFor, formatINR, type Quota } from "../fare";
import { candidateOriginDates, delayText, liveStatus } from "../live";
import { searchJourneys } from "../search";
import { getStation } from "../stations";
import type { ClassCode } from "../trains";
import { getTrain, runsOn } from "../trains";
import { BERTH_EXPLAINED, CLASS_GUIDE } from "./classGuide";
import { parse, type TimeWindow } from "./parser";
import { BADGE_INFO, rankJourneys, type Badge } from "./rank";
import { tatkalOptions } from "./tatkal";

export type SearchQuery = {
  from?: string;
  to?: string;
  date?: string;
  time?: TimeWindow;
  classes: ClassCode[];
  ac?: boolean;
  budget?: number;
  quota: Quota;
  prefer?: "fast" | "cheap" | "sure";
};

export type ChatContext = { query?: SearchQuery; awaiting?: "from" | "to" };

export type TrainCard = {
  number: string;
  name: string;
  from: string;
  to: string;
  date: string;
  dep: string;
  arr: string;
  duration: string;
  cls: ClassCode;
  fare: string;
  avail: string;
  availKind: string;
  chance: number;
  badges: { label: string; tone: string }[];
  why: string;
  href: string;
  tatkal?: { withKit: number; manual: number; demand: string };
};

export type Reply = {
  text: string;
  bullets?: string[];
  cards?: TrainCard[];
  actions?: { label: string; href: string }[];
  suggestions?: string[];
  context: ChatContext;
};

export const STARTERS = [
  "Delhi to Mumbai tomorrow night, AC under 3000",
  "kal subah Pune jana hai Mumbai se",
  "SL vs 3A, which is better?",
  "Tatkal tips for Bengaluru to Chennai",
  "Where is 12327 now?",
];

const cityOf = (code: string) => getStation(code)?.city ?? code;

export function reply(message: string, ctx: ChatContext, today: string, now: number): Reply {
  const p = parse(message, today);
  const I = p.intents;

  if (I.has("pnr")) return pnrReply(p.pnr!, ctx, now);
  if (I.has("live") || I.has("schedule")) return trainReply(p.trainNumber!, I.has("schedule"), ctx, today, now);
  if (I.has("classHelp")) return classReply(p.classes, ctx, message);
  if (I.has("bookings")) return bookingsReply(ctx, now);

  if (I.has("tatkal") && !p.places.length && /\b(tip|tips|how|kaise|kya|explain|rules|timing|timings|time|help|guide|what)\b/i.test(message)) return tatkalInfoReply(ctx);

  // --- search, possibly continuing an earlier one -------------------------
  const prev = ctx.query;
  const hasRefinement = !!(p.date || p.time || p.classes.length || p.ac !== undefined || p.budget || p.prefer || p.quota);
  let q: SearchQuery | undefined;

  if (ctx.awaiting && prev && p.places.length) {
    const code = p.places[0].code;
    q = { ...prev, [ctx.awaiting]: code };
    if (p.places[1] && !q.to) q.to = p.places[1].code;
  } else if (p.places.length) {
    const fresh = !prev || p.places.length >= 2;
    if (fresh) {
      q = { classes: [], quota: "GN", from: p.from, to: p.to ?? (p.from ? undefined : p.places[0].code) };
    } else {
      const place = p.places[0];
      q = place.role === "from" ? { ...prev!, from: place.code } : { ...prev!, to: place.code };
    }
  } else if (prev && (hasRefinement || /\b(more|other|another|cheaper|faster|instead|what about|aur|dusra|any)\b/i.test(message))) {
    q = { ...prev };
    if (/\bany (class|train)\b/i.test(message)) q = { ...q, classes: [], ac: undefined, budget: undefined };
  }

  if (q) {
    if (p.date) q.date = p.date;
    if (p.time) q.time = p.time;
    if (p.classes.length) q.classes = p.classes;
    if (p.ac !== undefined) q.ac = p.ac;
    if (p.budget) q.budget = p.budget;
    if (p.prefer) q.prefer = p.prefer;
    if (p.quota) q.quota = p.quota;
    if (p.overnight && !q.time) q.time = { label: "night", from: 1140, to: 1440 };
    return searchReply(q, today);
  }

  if (I.has("tatkal")) return tatkalInfoReply(ctx);
  if (I.has("greet") || I.has("help")) {
    return {
      text: "Namaste! I'm the EasyGo assistant. Ask me in plain English or Hinglish and I'll find trains, explain classes, check a PNR or tell you where a train is.",
      suggestions: STARTERS,
      context: ctx,
    };
  }
  if (I.has("thanks")) return { text: "Happy to help! Have a safe journey. 🚆", suggestions: ["Check my PNR", "Which class should I book?"], context: ctx };
  if (I.has("search")) return { text: "Sure! Where are you travelling from, and where to?", suggestions: ["Delhi to Jaipur tomorrow", "Mumbai to Goa this weekend"], context: ctx };

  return {
    text: "Sorry, I didn't quite get that. Try asking it like one of these:",
    suggestions: STARTERS,
    context: ctx,
  };
}

function searchReply(q: SearchQuery, today: string): Reply {
  if (!q.from || !q.to) {
    const missing = !q.from ? "from" : "to";
    const known = q.from ?? q.to;
    return {
      text: missing === "from" ? `Got it, going to **${cityOf(known!)}**. Where will you start from?` : `Starting from **${cityOf(known!)}**. Where do you want to go?`,
      suggestions: ["Delhi", "Mumbai", "Bengaluru", "Pune"].filter((c) => c !== cityOf(known!)),
      context: { query: q, awaiting: missing },
    };
  }
  if (q.from === q.to || cityOf(q.from) === cityOf(q.to)) {
    return { text: "From and to look like the same city. Which two places do you mean?", context: { query: { ...q, from: undefined, to: undefined } } };
  }

  const date = q.quota === "TQ" ? addDays(today, 1) : (q.date ?? addDays(today, 1));
  const from: string = q.from;
  const to: string = q.to;
  q = { ...q, date };
  const journeys = searchJourneys(from, to, date);
  const A = cityOf(from);
  const B = cityOf(to);
  const searchHref = `/trains/search?from=${q.from}&to=${q.to}&date=${date}${q.quota !== "GN" ? `&quota=${q.quota}` : ""}`;

  if (!journeys.length) {
    return {
      text: `I couldn't find a direct train from **${A}** to **${B}** in EasyGo's network. Try a nearby bigger city, or break the journey into two parts.`,
      suggestions: ["Delhi to Mumbai tomorrow", "Delhi to Jaipur tomorrow"],
      context: { query: q },
    };
  }

  let pool = journeys.filter((j) => j.runsOnDate);
  if (!pool.length) {
    for (let i = 1; i <= 7; i++) {
      const d = addDays(date, i);
      if (journeys.some((j) => runsOn(j.train, new Date(addDays(d, -(j.fromStop.day - 1)) + "T00:00:00Z").getUTCDay()))) {
        return {
          text: `No train on this route runs on **${fmtDate(date)}**. The next one is on **${fmtDate(d)}**.`,
          suggestions: [`Show trains on ${fmtDate(d)}`],
          context: { query: { ...q, date: d } },
        };
      }
    }
  }
  const filters: string[] = [];
  if (q.time) {
    const inWindow = pool.filter((j) => j.depMin % 1440 >= q.time!.from && j.depMin % 1440 < q.time!.to);
    if (inWindow.length) {
      pool = inWindow;
      filters.push(`${q.time.label} departures`);
    } else filters.push(`no ${q.time.label} trains, so showing all`);
  }
  if (q.classes.length) filters.push(q.classes.join("/"));
  else if (q.ac === true) filters.push("AC only");
  else if (q.ac === false) filters.push("non-AC");
  if (q.budget) filters.push(`under ${formatINR(q.budget)}`);
  if (q.quota === "TQ") filters.push("Tatkal");
  if (q.prefer) filters.push({ fast: "fastest first", cheap: "cheapest first", sure: "surest seat first" }[q.prefer]);

  const ranked = rankJourneys(pool, q.quota, today, { classes: q.classes, ac: q.ac, budget: q.budget, timeOfDay: undefined, prefer: q.prefer }).filter((r) => r.pick);
  if (!ranked.length) {
    return {
      text: `There are ${pool.length} trains from **${A}** to **${B}** on **${fmtDate(date)}**, but none have a bookable ${q.classes.join("/") || (q.ac ? "AC" : "")} class matching your filters.`,
      actions: [{ label: `See all ${pool.length} trains`, href: searchHref }],
      suggestions: ["Any class is fine", "What about the day after?"],
      context: { query: { ...q, classes: [], ac: undefined } },
    };
  }

  const overBudget = q.budget ? ranked.filter((r) => r.pick!.fare <= q.budget!).length === 0 : false;
  const hopeful = ranked.filter((r) => r.pick!.confirm >= 25);
  const shown = (hopeful.length ? hopeful : ranked).slice(0, 3);
  const cards: TrainCard[] = shown.map((r) => {
    const j = r.journey;
    const pick = r.pick!;
    const params = new URLSearchParams({ train: j.train.number, from: j.fromStop.code, to: j.toStop.code, date, class: pick.cls });
    if (q.quota !== "GN") params.set("quota", q.quota);
    return {
      number: j.train.number,
      name: j.train.name,
      from: j.fromStop.code,
      to: j.toStop.code,
      date,
      dep: fmtTime(j.depMin),
      arr: fmtTime(j.arrMin),
      duration: fmtDuration(j.duration),
      cls: pick.cls,
      fare: formatINR(pick.fare),
      avail: pick.avail.label,
      availKind: pick.avail.kind,
      chance: pick.confirm,
      badges: r.badges.map((b: Badge) => BADGE_INFO[b]),
      why: r.why,
      href: `/trains/book?${params}`,
    };
  });

  if (q.quota === "TQ") {
    const numbers = new Set(pool.map((j) => j.train.number));
    const opts = tatkalOptions(from, to, date).filter(
      (o) =>
        numbers.has(o.journey.train.number) &&
        (!q.classes.length || q.classes.includes(o.cls)) &&
        (q.ac === undefined || CLASS_GUIDE[o.cls].ac === q.ac),
    );
    // one class per train, everyday classes first unless the user asked for premium
    const premiumAsked = q.classes.some((c) => c === "1A" || c === "EC");
    const seen = new Set<string>();
    const top = opts
      .filter((o) => premiumAsked || (o.cls !== "1A" && o.cls !== "EC"))
      .filter((o) => !seen.has(o.journey.train.number) && !!seen.add(o.journey.train.number))
      .slice(0, 3);
    if (top.length) {
      const opensAc = `${fmtDate(addDays(date, -1))}`;
      const tqCards: TrainCard[] = top.map((o, i) => {
        const j = o.journey;
        const params = new URLSearchParams({ train: j.train.number, from: j.fromStop.code, to: j.toStop.code, date, class: o.cls, quota: "TQ" });
        return {
          number: j.train.number,
          name: j.train.name,
          from: j.fromStop.code,
          to: j.toStop.code,
          date,
          dep: fmtTime(j.depMin),
          arr: fmtTime(j.arrMin),
          duration: fmtDuration(j.duration),
          cls: o.cls,
          fare: formatINR(fareFor(j.train, o.cls, j.km, "TQ").total),
          avail: o.prediction.sellout === null ? "Rarely sells out" : `Sells out in ~${o.prediction.sellout < 120 ? `${o.prediction.sellout}s` : `${Math.round(o.prediction.sellout / 60)} min`}`,
          availKind: "TQ",
          chance: o.prediction.withKit,
          badges: i === 0 ? [{ label: "Try this first", tone: "bg-brand-600 text-white" }] : i === 1 ? [{ label: "Backup", tone: "bg-slate-100 text-slate-700" }] : [],
          why: o.prediction.tip,
          href: `/trains/book?${params}`,
          tatkal: { withKit: o.prediction.withKit, manual: o.prediction.manual, demand: o.prediction.demand },
        };
      });
      return {
        text: `Tatkal plan for **${A} → ${B}**, travelling **${fmtDate(date)}**. Booking opens **${opensAc}**. Here are the train/class combos with the best odds:`,
        bullets: [
          "Opens at 10:00 AM for AC classes and 11:00 AM for SL/2S, one day before the journey.",
          `With a saved Tatkal kit you'd finish in about 35 seconds instead of about 2 minutes. On busy trains that's the difference.`,
        ],
        cards: tqCards,
        actions: [
          { label: "Open Tatkal assistant", href: `/trains/tatkal?from=${q.from}&to=${q.to}` },
          { label: `See all ${pool.length} trains`, href: searchHref },
        ],
        suggestions: ["Only AC", "Only sleeper", "How does Tatkal work?"],
        context: { query: q },
      };
    }
  }

  const best = ranked[0];
  const bullets: string[] = [];
  if (hopeful.length && hopeful.length < ranked.length) bullets.push(`Skipped ${ranked.length - hopeful.length} train(s) whose best class is a long-shot waitlist.`);
  if (overBudget) bullets.push(`Nothing is under ${formatINR(q.budget!)}. These are the closest.`);
  if (best.pick!.avail.kind === "WL") {
    bullets.push(`Seats are tight. ${best.pick!.cls} ${best.pick!.avail.label} has a ${best.pick!.confirm}% chance of confirming.`);
  }

  return {
    text: `Found **${pool.length} train${pool.length === 1 ? "" : "s"}** from **${A}** to **${B}** on **${fmtDate(date)}**${filters.length ? ` (${filters.join(", ")})` : ""}. My top pick is **${best.journey.train.number} ${best.journey.train.name}** in **${best.pick!.cls}** (${CLASS_GUIDE[best.pick!.cls].name}).`,
    bullets,
    cards,
    actions: [
      { label: "See every train & class", href: searchHref },
      ...(q.quota === "TQ" ? [{ label: "Open Tatkal assistant", href: `/trains/tatkal?from=${q.from}&to=${q.to}` }] : []),
    ],
    suggestions: [
      q.prefer !== "cheap" ? "Cheaper options" : "Fastest instead",
      q.ac !== true ? "Only AC" : "Non-AC is fine",
      q.time?.label !== "morning" ? "Morning trains" : "Night trains",
      `What about ${fmtDate(addDays(date, 1))}?`,
      "Which class should I pick?",
    ],
    context: { query: q },
  };
}

function classReply(classes: ClassCode[], ctx: ChatContext, message: string): Reply {
  const berthQ = /\b(lower|middle|upper|side|berth|lb|mb|ub|su)\b/i.test(message) && !/\b(sleeper|sl class)\b/i.test(message);
  if (berthQ) {
    return {
      text: "Here's what the berth codes on your ticket mean:",
      bullets: BERTH_EXPLAINED.map(([code, name, text]) => `**${code} (${name})**: ${text}`),
      actions: [{ label: "See coach layouts", href: "/trains/class-guide#3A" }],
      suggestions: ["Which berth for elderly parents?", "SL vs 3A", "2A vs 1A"],
      context: ctx,
    };
  }
  if (classes.length >= 2) {
    const [a, b] = classes.map((c) => CLASS_GUIDE[c]);
    const cheaper = a.price <= b.price ? a : b;
    const comfier = a.comfort >= b.comfort ? a : b;
    return {
      text: `**${a.code} (${a.name})** vs **${b.code} (${b.name})**`,
      bullets: [
        `${a.code}: ${a.plain}`,
        `${b.code}: ${b.plain}`,
        cheaper === comfier
          ? `${cheaper.code} is both cheaper and comfier here.`
          : `${cheaper.code} is cheaper; ${comfier.code} is more comfortable${comfier.ac && !cheaper.ac ? " and has AC" : ""}.`,
        `Pick ${cheaper.code} for ${cheaper.goodFor[0].toLowerCase()}; pick ${comfier.code} for ${comfier.goodFor[0].toLowerCase()}.`,
      ],
      actions: [{ label: "Open the class guide", href: "/trains/class-guide" }],
      suggestions: ["Which class for elderly parents?", "What is a side lower berth?", "2A vs 1A"],
      context: ctx,
    };
  }
  if (classes.length === 1) {
    const g = CLASS_GUIDE[classes[0]];
    return {
      text: `**${g.code} = ${g.name}.** ${g.plain}`,
      bullets: [`Good for: ${g.goodFor.join(", ")}`, `Watch out: ${g.watchOut.join(", ")}`],
      actions: [{ label: "See coach layout", href: `/trains/class-guide#${g.code}` }],
      suggestions: [`${g.code} vs ${g.code === "3A" ? "2A" : "3A"}`, "Which class should I pick?"],
      context: ctx,
    };
  }
  return {
    text: "Quick cheat sheet. **AC classes:** 1A (private cabin) › 2A (2 berths + curtains) › 3A (3 berths, most popular) › 3E (budget AC). **Non-AC:** SL (sleeper berths), 2S (seats). **Day trains:** EC (wide seats), CC (AC chairs).",
    bullets: ["Overnight on a budget → SL (winter) or 3A (summer)", "Elderly parents → 2A, ask for lower berths", "Day trip under 8 hours → CC"],
    actions: [{ label: "Take the 30-second class quiz", href: "/trains/class-guide#quiz" }],
    suggestions: ["SL vs 3A", "What is 3E?", "What is a side upper berth?"],
    context: ctx,
  };
}

function tatkalInfoReply(ctx: ChatContext): Reply {
  return {
    text: "**Tatkal in 4 steps:** pick your train today, save travellers and payment in a **Tatkal kit**, be signed in 5 minutes early, and book the moment it opens.",
    bullets: [
      "Opens 1 day before the journey: 10:00 AM for AC, 11:00 AM for SL/2S",
      "Max 4 travellers per ticket, and confirmed Tatkal tickets aren't refundable",
      "Busy trains sell out in under a minute. Try a less popular class or train first if the odds are low",
    ],
    actions: [{ label: "Open Tatkal assistant", href: "/trains/tatkal" }],
    suggestions: ["Tatkal Delhi to Lucknow", "Tatkal Mumbai to Pune"],
    context: ctx,
  };
}

function pnrReply(pnr: string, ctx: ChatContext, now: number): Reply {
  const own = loadBookings().find((b) => b.pnr === pnr);
  const b0 = own ?? demoBooking(pnr);
  if (!b0) return { text: "That doesn't look like a valid PNR.", context: ctx };
  const b = withCurrentStatus(b0, now);
  return {
    text: `**PNR ${pnr}**: ${b.trainNumber} ${b.trainName}, ${cityOf(b.from)} → ${cityOf(b.to)} on **${fmtDate(b.boardingDate)}** (${b.cls}).${own ? "" : " _(sample ticket)_"}`,
    bullets: b.passengers.map((x, i) => `Traveller ${i + 1}: ${x.bookingStatus} → now **${x.currentStatus === "CAN" ? "Cancelled" : x.currentStatus}**`),
    actions: [{ label: "Open full PNR status", href: `/trains/pnr-status?pnr=${pnr}` }],
    suggestions: [`Where is ${b.trainNumber} now?`],
    context: ctx,
  };
}

function trainReply(number: string, schedule: boolean, ctx: ChatContext, today: string, now: number): Reply {
  const t = getTrain(number)!;
  if (schedule) {
    return {
      text: `**${t.number} ${t.name}** runs ${cityOf(t.from)} → ${cityOf(t.to)}, leaving at ${fmtTime(t.stops[0].dep!)} and stopping at ${t.stops.length - 2} stations on the way.`,
      actions: [{ label: "Full timetable", href: `/train/${t.number}` }],
      context: ctx,
    };
  }
  const start = candidateOriginDates(t, today).find((d) => runsOn(t, new Date(d + "T00:00:00Z").getUTCDay()) && liveStatus(t, d, now).phase !== "not-started");
  if (!start) {
    return {
      text: `**${t.number} ${t.name}** hasn't started its current run yet. It leaves ${getStation(t.from)?.name} at ${fmtTime(t.stops[0].dep!)}.`,
      actions: [{ label: "Live status", href: `/trains/live-status?train=${t.number}` }],
      context: ctx,
    };
  }
  const s = liveStatus(t, start, now);
  const st = s.stops;
  let text: string;
  if (s.phase === "completed") text = `**${t.number}** reached ${getStation(t.to)?.name} at ${fmtTime(st[st.length - 1].expArr!)} (${delayText(st[st.length - 1].delay)}).`;
  else if (s.atStation) text = `**${t.number}** is at **${getStation(st[s.lastIndex].stop.code)?.name}** (platform ${st[s.lastIndex].stop.platform}), ${delayText(s.delay).toLowerCase()}.`;
  else {
    const next = st[s.lastIndex + 1];
    text = `**${t.number}** is between ${cityOf(st[s.lastIndex].stop.code)} and ${cityOf(next.stop.code)}, ${delayText(next.delay).toLowerCase()}. It should reach **${getStation(next.stop.code)?.name}** at ${fmtTime(next.expArr!)}.`;
  }
  return {
    text: text + " _(simulated)_",
    actions: [{ label: "Open live status", href: `/trains/live-status?train=${t.number}&start=${start}` }],
    suggestions: [`${t.number} schedule`],
    context: ctx,
  };
}

function bookingsReply(ctx: ChatContext, now: number): Reply {
  const list = loadBookings().filter((b) => b.status === "BOOKED");
  if (!list.length) return { text: "You don't have any trips booked in this browser yet.", suggestions: STARTERS.slice(0, 2), context: ctx };
  return {
    text: `You have **${list.length}** active trip${list.length > 1 ? "s" : ""}:`,
    bullets: list.slice(0, 4).map((b) => {
      const c = withCurrentStatus(b, now);
      return `${fmtDate(b.boardingDate)}: ${cityOf(b.from)} → ${cityOf(b.to)}, ${b.trainNumber} (${b.cls}), PNR ${b.pnr}, ${c.passengers[0].currentStatus}`;
    }),
    actions: [{ label: "Open My Trips", href: "/trains/bookings" }],
    context: ctx,
  };
}
