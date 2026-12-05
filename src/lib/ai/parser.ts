// Rule-based natural-language understanding for travel questions in English
// and everyday Hinglish ("kal subah Pune jana hai"). No model, no API key:
// dictionaries + patterns, built to be swapped for a real model later.

import { addDays, weekday } from "../dates";
import type { Quota } from "../fare";
import { POPULAR_STATIONS, STATIONS } from "../stations";
import type { ClassCode } from "../trains";
import { getTrain } from "../trains";

export type TimeWindow = { label: string; from: number; to: number };

export type Parsed = {
  text: string;
  pnr?: string;
  trainNumber?: string;
  /** Places in the order mentioned, with the role we inferred. */
  places: { code: string; label: string; role: "from" | "to" | null }[];
  from?: string;
  to?: string;
  date?: string;
  time?: TimeWindow;
  classes: ClassCode[];
  ac?: boolean;
  budget?: number;
  quota?: Quota;
  prefer?: "fast" | "cheap" | "sure";
  overnight?: boolean;
  intents: Set<Intent>;
};

export type Intent = "greet" | "thanks" | "help" | "pnr" | "live" | "schedule" | "classHelp" | "tatkal" | "bookings" | "search";

// ---- places --------------------------------------------------------------

const CITY_ALIASES: Record<string, string> = {
  bombay: "Mumbai",
  mumbai: "Mumbai",
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  banglore: "Bengaluru",
  blr: "Bengaluru",
  calcutta: "Kolkata",
  kolkata: "Kolkata",
  madras: "Chennai",
  trivandrum: "Thiruvananthapuram",
  cochin: "Kochi",
  kochi: "Kochi",
  mysore: "Mysuru",
  banaras: "Varanasi",
  benaras: "Varanasi",
  kashi: "Varanasi",
  allahabad: "Prayagraj",
  poona: "Pune",
  baroda: "Vadodara",
  hubli: "Hubballi",
  mangalore: "Mangaluru",
  vizag: "Visakhapatnam",
  dilli: "Delhi",
  hyd: "Hyderabad",
  gulbarga: "Kalaburagi",
  nasik: "Nashik",
  trichy: "Tiruchirappalli",
  gauhati: "Guwahati",
  margao: "Goa",
  madgaon: "Goa",
  panjim: "Goa",
  ncr: "Delhi",
};

type PlaceEntry = { code: string; label: string };
const PLACES = new Map<string, PlaceEntry>();

function cityCode(city: string): string {
  const inCity = STATIONS.filter((s) => s.city === city);
  return (inCity.find((s) => POPULAR_STATIONS.includes(s.code)) ?? inCity[0]).code;
}

for (const s of STATIONS) {
  PLACES.set(s.name.toLowerCase(), { code: s.code, label: s.name });
  if (!PLACES.has(s.city.toLowerCase())) PLACES.set(s.city.toLowerCase(), { code: cityCode(s.city), label: s.city });
  // "Pune Junction" -> also "pune jn"
  const base = s.name.toLowerCase().replace(/ (junction|central|cantt|terminus|terminal)$/, "");
  if (!PLACES.has(base)) PLACES.set(base, { code: s.code, label: s.name });
}
for (const [alias, city] of Object.entries(CITY_ALIASES)) PLACES.set(alias, { code: cityCode(city), label: city });
const MAX_WORDS = Math.max(...[...PLACES.keys()].map((k) => k.split(" ").length));

const FROM_BEFORE = new Set(["from", "frm", "leaving", "departing", "start"]);
const TO_BEFORE = new Set(["to", "for", "till", "towards", "reach", "reaching", "into"]);
const FROM_AFTER = new Set(["se", "say", "sey"]);
const TO_AFTER = new Set(["jana", "jaana", "jaane", "jane", "tak", "ko", "ke", "jaunga", "jaungi", "pahunchna"]);

// ---- dates ---------------------------------------------------------------

const WEEKDAYS: Record<string, number> = {
  sunday: 0, sun: 0, ravivar: 0, itwar: 0,
  monday: 1, mon: 1, somvar: 1,
  tuesday: 2, tue: 2, tues: 2, mangalvar: 2,
  wednesday: 3, wed: 3, budhvar: 3,
  thursday: 4, thu: 4, thurs: 4, guruvar: 4, brihaspativar: 4,
  friday: 5, fri: 5, shukravar: 5,
  saturday: 6, sat: 6, shanivar: 6,
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function nextOnOrAfter(today: string, d: number, strictlyAfter: boolean): string {
  let diff = (d - weekday(today) + 7) % 7;
  if (strictlyAfter && diff === 0) diff = 7;
  return addDays(today, diff);
}

function dateFrom(day: number, month: number, today: string, year?: number): string | undefined {
  const y0 = year ?? Number(today.slice(0, 4));
  const mk = (y: number) => `${y}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  let iso = mk(y0);
  if (Number.isNaN(Date.parse(iso + "T00:00:00Z")) || new Date(iso + "T00:00:00Z").getUTCDate() !== day) return undefined;
  if (!year && iso < today) iso = mk(y0 + 1);
  return iso;
}

function parseDate(t: string, today: string): string | undefined {
  if (/\b(day after tomorrow|parso|parson|parsoon)\b/.test(t)) return addDays(today, 2);
  if (/\b(tomorrow|tmrw|tmr|tommorow|tomorow|kal)\b/.test(t)) return addDays(today, 1);
  if (/\b(today|aaj|tonight|abhi)\b/.test(t)) return today;
  const inDays = t.match(/\b(?:in|after)\s+(\d{1,2})\s+days?\b/) ?? t.match(/\b(\d{1,2})\s+din\s+(?:baad|bad|mein)\b/);
  if (inDays) return addDays(today, Number(inDays[1]));
  if (/\bnext week\b|\bagle hafte\b/.test(t)) return addDays(today, 7);
  if (/\b(this )?weekend\b/.test(t)) return nextOnOrAfter(today, 6, false);

  const dm = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS.join("|")})[a-z]*\\b(?:\\s+(\\d{4}))?`));
  if (dm) return dateFrom(Number(dm[1]), MONTHS.indexOf(dm[2]), today, dm[3] ? Number(dm[3]) : undefined);
  const md = t.match(new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  if (md) return dateFrom(Number(md[2]), MONTHS.indexOf(md[1]), today);
  const num = t.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/);
  if (num) {
    const y = num[3] ? Number(num[3].length === 2 ? "20" + num[3] : num[3]) : undefined;
    return dateFrom(Number(num[1]), Number(num[2]) - 1, today, y);
  }
  const wd = t.match(/\b(next|this|agle|is)?\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thu|fri|sat|ravivar|itwar|somvar|mangalvar|budhvar|guruvar|brihaspativar|shukravar|shanivar)\b/);
  if (wd) return nextOnOrAfter(today, WEEKDAYS[wd[2]], wd[1] === "next" || wd[1] === "agle");
  return undefined;
}

// ---- classes ---------------------------------------------------------------

const CLASS_PATTERNS: [RegExp, ClassCode][] = [
  [/\b(1a|1ac|1 ac|first ac|first class|1st ac|ac first)\b/, "1A"],
  [/\b(2a|2ac|2 ac|second ac|2nd ac|ac 2 tier|2 tier|two tier)\b/, "2A"],
  [/\b(3e|3 economy|ac economy|3ac economy|economy)\b/, "3E"],
  [/\b(3a|3ac|3 ac|third ac|3rd ac|ac 3 tier|3 tier|three tier)\b/, "3A"],
  [/\b(sl|sleeper|sleeper class|non ac sleeper)\b/, "SL"],
  [/\b(cc|chair car|ac chair|chaircar)\b/, "CC"],
  [/\b(ec|executive|executive chair|exec)\b/, "EC"],
  [/\b(2s|second sitting|sitting|general seat)\b/, "2S"],
];

// ---- main -------------------------------------------------------------------

export function parse(input: string, today: string): Parsed {
  const raw = input.trim();
  const t = raw
    .toLowerCase()
    .replace(/₹/g, " rs ")
    .replace(/[→>–—]/g, " to ")
    .replace(/[^a-z0-9/.\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const p: Parsed = { text: raw, places: [], classes: [], intents: new Set() };

  // numbers first, so they don't look like budgets or dates
  const pnr = t.match(/\b(\d{10})\b/);
  if (pnr) p.pnr = pnr[1];
  const trainNum = t.match(/\b(\d{5})\b/);
  if (trainNum && getTrain(trainNum[1])) p.trainNumber = trainNum[1];
  const tNoNums = t.replace(/\b\d{10}\b|\b\d{5}\b/g, " ");

  // places: greedy longest n-gram match
  const words = tNoNums.split(" ").filter(Boolean);
  const rawUpper = new Set(raw.split(/[^A-Za-z]+/).filter((w) => w.length >= 2 && w === w.toUpperCase()));
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(MAX_WORDS, words.length - i); n >= 1; n--) {
      const phrase = words.slice(i, i + n).join(" ");
      let entry = PLACES.get(phrase);
      if (!entry && n === 1 && rawUpper.has(phrase.toUpperCase())) {
        const st = STATIONS.find((s) => s.code === phrase.toUpperCase());
        if (st) entry = { code: st.code, label: st.name };
      }
      if (entry && !p.places.some((x) => x.code === entry!.code)) {
        const prev = words[i - 1];
        const next = words[i + n];
        const next2 = words.slice(i + n, i + n + 2).join(" ");
        let role: "from" | "to" | null = null;
        if (FROM_BEFORE.has(prev) || FROM_AFTER.has(next)) role = "from";
        else if (TO_BEFORE.has(prev) || TO_AFTER.has(next) || next2 === "ke liye") role = "to";
        p.places.push({ ...entry, role });
        i += n - 1;
        break;
      }
    }
  }
  // fill in missing roles
  const pl = p.places;
  if (pl.length >= 2) {
    const [a, b] = pl;
    if (!a.role && !b.role) {
      a.role = "from";
      b.role = "to";
    } else if (!a.role) a.role = b.role === "from" ? "to" : "from";
    else if (!b.role) b.role = a.role === "from" ? "to" : "from";
  }
  p.from = pl.find((x) => x.role === "from")?.code;
  p.to = pl.find((x) => x.role === "to")?.code;

  p.date = parseDate(tNoNums, today);

  // time of day
  if (/\b(early morning|subah subah|before sunrise)\b/.test(t)) p.time = { label: "early morning", from: 0, to: 360 };
  else if (/\b(morning|subah|savere|am)\b/.test(t)) p.time = { label: "morning", from: 300, to: 720 };
  else if (/\b(afternoon|dopahar|dophar|noon)\b/.test(t)) p.time = { label: "afternoon", from: 720, to: 1020 };
  else if (/\b(evening|shaam|sham|pm)\b/.test(t)) p.time = { label: "evening", from: 960, to: 1260 };
  else if (/\b(night|raat|rat|overnight|late night)\b/.test(t)) p.time = { label: "night", from: 1140, to: 1440 };
  if (/\b(overnight|raat bhar|sleep|sleeping|sona)\b/.test(t)) p.overnight = true;

  // classes & AC
  for (const [re, cls] of CLASS_PATTERNS) if (re.test(t) && !p.classes.includes(cls)) p.classes.push(cls);
  if (/\b(non ac|non-ac|nonac|without ac|bina ac)\b/.test(t)) p.ac = false;
  else if (/\bac\b/.test(t.replace(/\b(1|2|3)\s?ac\b|\b(first|second|third|1st|2nd|3rd) ac\b|ac (chair|economy|2 tier|3 tier|first)/g, ""))) p.ac = true;

  // budget
  const b =
    tNoNums.match(/\b(?:under|below|less than|within|max|maximum|upto|up to|budget|under rs|below rs)\s*(?:of\s*)?(?:rs\.?|inr|rupees)?\s*(\d{2,6})\b/) ??
    tNoNums.match(/\b(?:rs\.?|inr)\s*(\d{2,6})\b/) ??
    tNoNums.match(/\b(\d{2,6})\s*(?:rs|rupees|inr|ke andar|tak ka|se kam)\b/);
  if (b) p.budget = Number(b[1]);

  if (/\b(tatkal|tatkaal|tatkl|urgent ticket|last minute)\b/.test(t)) p.quota = "TQ";
  if (/\b(ladies|women quota|lady quota)\b/.test(t)) p.quota = "LD";

  if (/\b(fastest|fast|quick|quickest|jaldi|shortest)\b/.test(t)) p.prefer = "fast";
  if (/\b(cheap|cheapest|sasta|sasti|lowest|low price|economical|cheaper|kam paise)\b/.test(t)) p.prefer = "cheap";
  if (/\b(confirm|confirmed|sure|surely|guaranteed|pakka|pakki|definite)\b/.test(t)) p.prefer = "sure";

  // intents
  const I = p.intents;
  if (/^(hi|hello|hey|hii|namaste|namaskar|yo|good (morning|evening|afternoon))\b/.test(t)) I.add("greet");
  if (/\b(thanks|thank you|thx|dhanyavad|dhanyawad|shukriya)\b/.test(t)) I.add("thanks");
  if (/\b(help|what can you do|how does this work|kya kar sakte)\b/.test(t)) I.add("help");
  if (p.pnr) I.add("pnr");
  if (p.trainNumber && /\b(where|live|running|status|kahan|kaha|late|delay|position|reach|arrive|pahunch)\b/.test(t)) I.add("live");
  else if (p.trainNumber && /\b(schedule|route|timetable|stops|time table|halts)\b/.test(t)) I.add("schedule");
  else if (p.trainNumber && !pl.length) I.add("live");
  const classQuestion = /\b(what is|whats|what s|difference|diff|vs|versus|which class|explain|meaning|kya hai|kya hota|better|confus|compare|matlab|samjha|kaunsa|kaun sa|which seat|berth)\b/.test(t);
  if ((classQuestion && (p.classes.length || /\bclass|berth|seat|coach\b/.test(t))) || (p.classes.length >= 2 && !pl.length)) I.add("classHelp");
  if (p.quota === "TQ" && !pl.length) I.add("tatkal");
  if (/\b(my (booking|bookings|trip|trips|ticket|tickets))\b/.test(t)) I.add("bookings");
  if (pl.length || (/\b(train|trains|ticket|book|jana|travel|going)\b/.test(t) && !I.has("classHelp") && !I.has("tatkal") && !p.trainNumber && !p.pnr)) I.add("search");

  return p;
}
