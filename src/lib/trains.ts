// Mock train network. Trains are generated deterministically from a set of
// corridors (ordered stations with approximate distances). The output is a
// stable list of trains with full timetables, classes and running days.

import { seeded } from "./rng";
import { getStation, platformCount } from "./stations";

export type ClassCode = "1A" | "2A" | "3A" | "3E" | "SL" | "CC" | "EC" | "2S";
export type TrainType = "RAJ" | "SHT" | "VB" | "VBS" | "DUR" | "SF" | "EXP" | "MAIL" | "HUM" | "GR" | "JS" | "TEJ" | "IC";

export type Stop = {
  code: string;
  /** Minutes from origin-day midnight. null at origin. */
  arr: number | null;
  /** Minutes from origin-day midnight. null at destination. */
  dep: number | null;
  /** Day of journey, 1-based (1 = origin day). */
  day: number;
  km: number;
  halt: number;
  platform: number;
};

export type Train = {
  number: string;
  name: string;
  type: TrainType;
  from: string;
  to: string;
  stops: Stop[];
  /** Index 0 = Sunday. Days the train leaves its origin. */
  runDays: boolean[];
  classes: ClassCode[];
  pantry: boolean;
  superfast: boolean;
};

export const CLASS_INFO: Record<ClassCode, { name: string; short: string; prefix: string; seats: number; ac: boolean }> = {
  "1A": { name: "First AC", short: "1A", prefix: "H", seats: 24, ac: true },
  "2A": { name: "AC 2 Tier", short: "2A", prefix: "A", seats: 46, ac: true },
  "3A": { name: "AC 3 Tier", short: "3A", prefix: "B", seats: 64, ac: true },
  "3E": { name: "AC 3 Economy", short: "3E", prefix: "M", seats: 80, ac: true },
  SL: { name: "Sleeper", short: "SL", prefix: "S", seats: 72, ac: false },
  CC: { name: "AC Chair Car", short: "CC", prefix: "C", seats: 78, ac: true },
  EC: { name: "Executive Chair Car", short: "EC", prefix: "E", seats: 56, ac: true },
  "2S": { name: "Second Sitting", short: "2S", prefix: "D", seats: 108, ac: false },
};

export const CLASS_ORDER: ClassCode[] = ["1A", "EC", "2A", "3A", "3E", "CC", "SL", "2S"];

export const TYPE_INFO: Record<TrainType, { label: string; category: string; speed: number; premium: boolean; superfast: boolean; window: [number, number] }> = {
  RAJ: { label: "Rajdhani Express", category: "Rajdhani", speed: 78, premium: true, superfast: true, window: [960, 1080] },
  SHT: { label: "Shatabdi Express", category: "Shatabdi", speed: 80, premium: true, superfast: true, window: [355, 450] },
  VB: { label: "Vande Bharat Express", category: "Vande Bharat", speed: 84, premium: true, superfast: true, window: [330, 900] },
  VBS: { label: "Vande Bharat Sleeper", category: "Vande Bharat", speed: 80, premium: true, superfast: true, window: [1140, 1260] },
  DUR: { label: "Duronto Express", category: "Duronto", speed: 74, premium: true, superfast: true, window: [1260, 1380] },
  SF: { label: "Superfast Express", category: "Superfast", speed: 64, premium: false, superfast: true, window: [0, 1435] },
  EXP: { label: "Express", category: "Mail/Express", speed: 56, premium: false, superfast: false, window: [0, 1435] },
  MAIL: { label: "Mail", category: "Mail/Express", speed: 60, premium: false, superfast: true, window: [1140, 1380] },
  HUM: { label: "Humsafar Express", category: "Humsafar", speed: 64, premium: false, superfast: true, window: [600, 1320] },
  GR: { label: "Garib Rath Express", category: "Garib Rath", speed: 60, premium: false, superfast: true, window: [900, 1320] },
  JS: { label: "Jan Shatabdi Express", category: "Jan Shatabdi", speed: 62, premium: false, superfast: true, window: [300, 900] },
  TEJ: { label: "Tejas Express", category: "Tejas", speed: 76, premium: true, superfast: true, window: [360, 840] },
  IC: { label: "Intercity Express", category: "Intercity", speed: 55, premium: false, superfast: false, window: [360, 1080] },
};

const NUMBER_RANGE: Record<TrainType, [number, number]> = {
  RAJ: [12301, 12499],
  SHT: [12001, 12049],
  VB: [20601, 20999],
  VBS: [26301, 26399],
  DUR: [12201, 12299],
  SF: [12501, 12999],
  EXP: [11001, 19599],
  MAIL: [12101, 12199],
  HUM: [22901, 22999],
  GR: [12901, 12999],
  JS: [12051, 12099],
  TEJ: [22101, 22199],
  IC: [12601, 12699],
};

type Corridor = {
  stations: [string, number][];
  starts?: string[];
  ends?: string[];
  types: TrainType[];
};

const CORRIDORS: Corridor[] = [
  { // Delhi - Mumbai (Western)
    stations: [["NDLS", 0], ["MTJ", 141], ["SWM", 362], ["KOTA", 465], ["RTM", 731], ["BRC", 992], ["ST", 1121], ["MMCT", 1384]],
    starts: ["NDLS", "NZM"], ends: ["MMCT", "BDTS"],
    types: ["RAJ", "RAJ", "DUR", "SF", "MAIL", "EXP", "GR", "HUM"],
  },
  { // Delhi - Mumbai (Central)
    stations: [["NZM", 0], ["AGC", 188], ["GWL", 306], ["VGLJ", 403], ["BPL", 701], ["ET", 793], ["BSL", 1100], ["NK", 1287], ["KYN", 1489], ["CSMT", 1541]],
    starts: ["NZM", "NDLS"], ends: ["CSMT", "LTT"],
    types: ["RAJ", "SF", "MAIL", "EXP"],
  },
  { // Delhi - Chennai
    stations: [["NDLS", 0], ["AGC", 195], ["GWL", 313], ["VGLJ", 410], ["BPL", 708], ["ET", 800], ["NGP", 1093], ["BZA", 1793], ["MAS", 2182]],
    starts: ["NDLS", "NZM"], types: ["RAJ", "SF", "EXP", "GR"],
  },
  { // Delhi - Bengaluru
    stations: [["NZM", 0], ["AGC", 188], ["VGLJ", 403], ["BPL", 701], ["NGP", 1086], ["SC", 1661], ["GTL", 2000], ["SBC", 2365]],
    ends: ["SBC", "YPR"], types: ["RAJ", "SF", "EXP"],
  },
  { // Mumbai - Pune - Chennai
    stations: [["CSMT", 0], ["KYN", 54], ["PUNE", 192], ["SUR", 455], ["KLBG", 570], ["RC", 680], ["GTL", 790], ["MAS", 1279]],
    starts: ["CSMT", "LTT"], types: ["MAIL", "SF", "EXP"],
  },
  { // Mumbai - Bengaluru
    stations: [["CSMT", 0], ["KYN", 54], ["PUNE", 192], ["MRJ", 472], ["HBL", 668], ["SBC", 1137]],
    starts: ["CSMT", "LTT"], ends: ["SBC", "YPR"], types: ["SF", "EXP", "EXP"],
  },
  { // Mumbai - Pune (short)
    stations: [["CSMT", 0], ["KYN", 54], ["PUNE", 192]],
    types: ["SHT", "IC", "JS", "SF", "VB"],
  },
  { // Konkan
    stations: [["LTT", 0], ["PNVL", 47], ["RN", 312], ["KRMI", 560], ["MAO", 584], ["MAQ", 900], ["ERS", 1312], ["TVC", 1532]],
    starts: ["LTT", "CSMT"], types: ["RAJ", "DUR", "SF", "EXP"],
  },
  { // Mumbai - Goa
    stations: [["CSMT", 0], ["PNVL", 49], ["RN", 314], ["KRMI", 562], ["MAO", 586]],
    types: ["VB", "TEJ", "JS", "EXP"],
  },
  { // Mumbai - Ahmedabad
    stations: [["MMCT", 0], ["ST", 263], ["BRC", 392], ["ADI", 492]],
    starts: ["MMCT", "BDTS"], types: ["SHT", "VB", "TEJ", "SF", "GR", "IC"],
  },
  { // Delhi - Kolkata
    stations: [["NDLS", 0], ["CNB", 440], ["PRYJ", 634], ["DDU", 787], ["DHN", 1182], ["ASN", 1240], ["HWH", 1447]],
    starts: ["NDLS", "ANVT"], ends: ["HWH", "SDAH"], types: ["RAJ", "RAJ", "DUR", "SF", "MAIL", "EXP", "HUM"],
  },
  { // Delhi - Lucknow
    stations: [["NDLS", 0], ["CNB", 440], ["LKO", 512]],
    types: ["SHT", "TEJ", "SF", "MAIL", "EXP"],
  },
  { // Delhi - Varanasi
    stations: [["NDLS", 0], ["CNB", 440], ["PRYJ", 634], ["BSB", 764]],
    types: ["VB", "SF", "EXP"],
  },
  { // Delhi - Patna
    stations: [["NDLS", 0], ["CNB", 440], ["PRYJ", 634], ["DDU", 787], ["PNBE", 999]],
    starts: ["NDLS", "ANVT"], types: ["RAJ", "SF", "EXP", "HUM"],
  },
  { // Delhi - Jaipur - Ajmer
    stations: [["NDLS", 0], ["JP", 309], ["AII", 444]],
    types: ["SHT", "VB", "SF", "IC"],
  },
  { // Delhi - Jodhpur
    stations: [["DLI", 0], ["JP", 308], ["JU", 621]],
    types: ["SF", "EXP", "MAIL"],
  },
  { // Delhi - Ahmedabad
    stations: [["DLI", 0], ["JP", 308], ["AII", 443], ["ABR", 830], ["ADI", 934]],
    types: ["SF", "MAIL", "EXP"],
  },
  { // Delhi - Chandigarh
    stations: [["NDLS", 0], ["UMB", 199], ["CDG", 245]],
    types: ["SHT", "SHT", "VB", "JS", "IC"],
  },
  { // Delhi - Amritsar
    stations: [["NDLS", 0], ["UMB", 199], ["LDH", 313], ["JUC", 359], ["ASR", 448]],
    types: ["SHT", "VB", "SF", "MAIL", "EXP"],
  },
  { // Delhi - Jammu
    stations: [["NDLS", 0], ["UMB", 199], ["LDH", 313], ["JUC", 359], ["JAT", 577]],
    types: ["RAJ", "SF", "EXP"],
  },
  { // Kolkata - Chennai
    stations: [["HWH", 0], ["BBS", 440], ["VSKP", 879], ["BZA", 1229], ["MAS", 1661]],
    types: ["DUR", "SF", "MAIL", "EXP"],
  },
  { // Kolkata - Bhubaneswar
    stations: [["HWH", 0], ["BBS", 440]],
    types: ["SHT", "VB", "JS"],
  },
  { // Chennai - Bengaluru
    stations: [["MAS", 0], ["KPD", 129], ["SBC", 362]],
    types: ["SHT", "VB", "SF", "EXP"],
  },
  { // Bengaluru - Mysuru
    stations: [["SBC", 0], ["MYS", 139]],
    types: ["SHT", "VB", "EXP"],
  },
  { // Chennai - Coimbatore
    stations: [["MAS", 0], ["KPD", 129], ["SA", 335], ["ED", 395], ["CBE", 497]],
    types: ["SHT", "VB", "SF", "EXP"],
  },
  { // Chennai - Madurai
    stations: [["MS", 0], ["TPJ", 337], ["MDU", 493]],
    types: ["TEJ", "VB", "SF", "EXP"],
  },
  { // Hyderabad - Chennai
    stations: [["SC", 0], ["BZA", 351], ["MAS", 784]],
    starts: ["SC", "HYB"], types: ["SF", "EXP", "MAIL"],
  },
  { // Hyderabad - Bengaluru
    stations: [["KCG", 0], ["GTL", 360], ["SBC", 611]],
    ends: ["SBC", "YPR"], types: ["VB", "SF", "EXP"],
  },
  { // Mumbai - Hyderabad
    stations: [["CSMT", 0], ["KYN", 54], ["PUNE", 192], ["SUR", 455], ["KLBG", 570], ["SC", 789]],
    ends: ["SC", "HYB"], types: ["SF", "EXP", "MAIL"],
  },
  { // Kolkata - Guwahati
    stations: [["HWH", 0], ["NJP", 566], ["GHY", 976]],
    starts: ["HWH", "SDAH"], types: ["SF", "EXP", "MAIL", "VBS"],
  },
  { // Pune - Nagpur
    stations: [["PUNE", 0], ["BSL", 520], ["NGP", 890]],
    types: ["SF", "EXP", "GR"],
  },
  { // Mumbai - Jaipur
    stations: [["BDTS", 0], ["ST", 260], ["BRC", 389], ["RTM", 650], ["KOTA", 916], ["SWM", 1024], ["JP", 1155]],
    types: ["SF", "EXP"],
  },
  { // Bengaluru - Kerala
    stations: [["SBC", 0], ["SA", 210], ["ED", 270], ["CBE", 370], ["ERS", 590], ["TVC", 810]],
    starts: ["SBC", "YPR"], types: ["VB", "SF", "EXP", "MAIL"],
  },
  { // Bengaluru - Goa
    stations: [["YPR", 0], ["HBL", 469], ["MAO", 690]],
    types: ["SF", "EXP"],
  },
  { // Mumbai - Nagpur
    stations: [["CSMT", 0], ["KYN", 54], ["NK", 187], ["BSL", 443], ["NGP", 837]],
    types: ["DUR", "SF", "VBS", "EXP"],
  },
];

function classesFor(type: TrainType, km: number, r: ReturnType<typeof seeded>): ClassCode[] {
  switch (type) {
    case "RAJ":
    case "VBS":
      return ["1A", "2A", "3A"];
    case "DUR":
      return ["1A", "2A", "3A", "SL"];
    case "SHT":
    case "VB":
    case "TEJ":
      return ["EC", "CC"];
    case "HUM":
      return ["3A", "3E"];
    case "GR":
      return ["3A", "CC"];
    case "JS":
    case "IC":
      return ["CC", "2S"];
    case "SF": {
      const c: ClassCode[] = [];
      if (r.chance(0.4)) c.push("1A");
      c.push("2A", "3A");
      if (r.chance(0.35)) c.push("3E");
      c.push("SL");
      if (km < 700 && r.chance(0.4)) c.push("2S");
      return c;
    }
    default: {
      const c: ClassCode[] = [];
      if (r.chance(0.25)) c.push("1A");
      c.push("2A", "3A", "SL");
      if (km < 900 && r.chance(0.35)) c.push("2S");
      return c;
    }
  }
}

function runDaysFor(type: TrainType, r: ReturnType<typeof seeded>): boolean[] {
  const all = [true, true, true, true, true, true, true];
  if (type === "SHT" || type === "VB" || type === "TEJ" || type === "JS") {
    if (r.chance(0.5)) return all;
    const off = r.int(0, 6);
    return all.map((_, i) => i !== off);
  }
  if (r.chance(type === "RAJ" || type === "MAIL" ? 0.75 : 0.55)) return all;
  const n = r.int(1, 4);
  const days = [false, false, false, false, false, false, false];
  while (days.filter(Boolean).length < n) days[r.int(0, 6)] = true;
  return days;
}

function cityOf(code: string) {
  return getStation(code)?.city ?? code;
}

function nameFor(type: TrainType, from: string, to: string): string {
  const a = cityOf(from);
  const b = cityOf(to);
  const label = TYPE_INFO[type].label;
  if (type === "RAJ") return `${a === "Delhi" ? b : a} ${label}`;
  return `${a} ${b} ${label}`;
}

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

function build(): Train[] {
  const used = new Set<number>();
  const trains: Train[] = [];

  CORRIDORS.forEach((corr, ci) => {
    const total = corr.stations[corr.stations.length - 1][1];
    corr.types.forEach((type, ti) => {
      const key = `c${ci}-t${ti}-${type}`;
      const r = seeded(key);
      const [lo, hi] = NUMBER_RANGE[type];
      let base = r.int(lo, hi);
      if (base % 2 === 0) base -= 1;
      while (used.has(base) || used.has(base + 1)) base = base + 2 > hi ? lo | 1 : base + 2;
      used.add(base);
      used.add(base + 1);

      const startCode = corr.starts ? r.pick(corr.starts) : corr.stations[0][0];
      const endCode = corr.ends ? r.pick(corr.ends) : corr.stations[corr.stations.length - 1][0];
      const classes = classesFor(type, total, r);
      const info = TYPE_INFO[type];

      for (let dir = 0; dir < 2; dir++) {
        const dr = seeded(`${key}-d${dir}`);
        let list = corr.stations.map(([c, km]) => [c, km] as [string, number]);
        list[0] = [startCode, 0];
        list[list.length - 1] = [endCode, total];
        if (dir === 1) list = list.reverse().map(([c, km]) => [c, total - km]);

        // premium trains skip some intermediate stations
        const keep = list.filter((_, i) => i === 0 || i === list.length - 1 || dr.chance(info.premium ? 0.65 : 0.92));

        const speed = info.speed * (0.92 + dr.next() * 0.16);
        let t = round5(info.window[0] + dr.next() * (info.window[1] - info.window[0]));
        const stops: Stop[] = [];
        keep.forEach(([code, km], i) => {
          const pf = 1 + dr.int(0, platformCount(code) - 1);
          if (i === 0) {
            stops.push({ code, arr: null, dep: t, day: 1, km, halt: 0, platform: pf });
            return;
          }
          const travel = round5(((km - keep[i - 1][1]) / speed) * 60);
          const arr = t + travel;
          if (i === keep.length - 1) {
            stops.push({ code, arr, dep: null, day: Math.floor(arr / 1440) + 1, km, halt: 0, platform: pf });
            return;
          }
          const halt = info.premium ? dr.pick([2, 5, 5, 5, 10]) : dr.pick([2, 3, 5, 5, 5, 10, 10, 15, 20]);
          stops.push({ code, arr, dep: arr + halt, day: Math.floor(arr / 1440) + 1, km, halt, platform: pf });
          t = arr + halt;
        });

        const from = keep[0][0];
        const to = keep[keep.length - 1][0];
        const km = total;
        trains.push({
          number: String(base + dir),
          name: nameFor(type, from, to),
          type,
          from,
          to,
          stops,
          runDays: runDaysFor(type, dr),
          classes,
          pantry: type === "RAJ" || type === "DUR" || type === "VBS" || (km > 700 && (type === "SF" || type === "MAIL" || type === "HUM")),
          superfast: info.superfast,
        });
      }
    });
  });

  return trains.sort((a, b) => a.number.localeCompare(b.number));
}

export const TRAINS: Train[] = build();
const BY_NUMBER = new Map(TRAINS.map((t) => [t.number, t]));

export function getTrain(number: string | null | undefined): Train | undefined {
  return number ? BY_NUMBER.get(number.trim()) : undefined;
}

export function searchTrainsByText(q: string, limit = 10): Train[] {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  return TRAINS.filter((t) => t.number.startsWith(query) || t.name.toLowerCase().includes(query)).slice(0, limit);
}

export function trainDuration(t: Train): number {
  return (t.stops[t.stops.length - 1].arr ?? 0) - (t.stops[0].dep ?? 0);
}

export function runsOn(t: Train, weekdayIndex: number): boolean {
  return t.runDays[((weekdayIndex % 7) + 7) % 7];
}
