// Plain-language class guide and a rule-based class recommender.

import type { Availability } from "../availability";
import type { ClassCode } from "../trains";

export type Layout = "berth8" | "berth8e" | "berth6" | "cabin" | "chair5" | "chair4" | "bench6";

export type ClassGuide = {
  code: ClassCode;
  name: string;
  /** Short subtitle shown under the class code. */
  tagline: string;
  /** One or two sentences, no jargon. */
  plain: string;
  ac: boolean;
  bedding: boolean;
  sleeper: boolean;
  layout: Layout;
  comfort: number; // 1..5
  privacy: number; // 1..5
  price: number; // 1..5 (5 = most expensive)
  goodFor: string[];
  watchOut: string[];
};

export const CLASS_GUIDE: Record<ClassCode, ClassGuide> = {
  SL: {
    code: "SL",
    name: "Sleeper",
    tagline: "Non-AC · berths",
    plain: "The cheapest way to lie down overnight. Fans and open windows instead of AC, no bedding, and coaches can get crowded.",
    ac: false,
    bedding: false,
    sleeper: true,
    layout: "berth8",
    comfort: 2,
    privacy: 1,
    price: 1,
    goodFor: ["Lowest price for overnight trips", "Mild weather (winter, monsoon)", "Students & budget travellers"],
    watchOut: ["Hot in summer", "Bring your own sheet & pillow", "Unreserved passengers sometimes board"],
  },
  "3E": {
    code: "3E",
    name: "AC 3 Economy",
    tagline: "AC · tighter berths",
    plain: "A budget version of AC 3 Tier: AC and bedding, but slightly narrower berths and three side berths instead of two.",
    ac: true,
    bedding: true,
    sleeper: true,
    layout: "berth8e",
    comfort: 3,
    privacy: 2,
    price: 2,
    goodFor: ["AC on a budget", "Summer overnight trips"],
    watchOut: ["Less headroom on middle/upper berths", "Not on every train"],
  },
  "3A": {
    code: "3A",
    name: "AC 3 Tier",
    tagline: "AC · 3 berths stacked",
    plain: "The most popular AC class. Three berths stacked on each side plus two side berths, with AC and bedding provided.",
    ac: true,
    bedding: true,
    sleeper: true,
    layout: "berth8",
    comfort: 3,
    privacy: 2,
    price: 3,
    goodFor: ["Best value for overnight trips", "Families", "Summer travel"],
    watchOut: ["Sells out first, so book early", "Middle berth must be folded in the daytime"],
  },
  "2A": {
    code: "2A",
    name: "AC 2 Tier",
    tagline: "AC · 2 berths, curtains",
    plain: "Only two berths stacked, so there's room to sit up. Curtains give each bay privacy. Quieter and less crowded than 3A.",
    ac: true,
    bedding: true,
    sleeper: true,
    layout: "berth6",
    comfort: 4,
    privacy: 4,
    price: 4,
    goodFor: ["Elderly travellers", "Long journeys", "Working or resting in peace"],
    watchOut: ["About 1.5× the price of 3A"],
  },
  "1A": {
    code: "1A",
    name: "First AC",
    tagline: "AC · lockable cabins",
    plain: "Private cabins with a door you can lock, for 2 or 4 people. The quietest and most comfortable way to travel by train.",
    ac: true,
    bedding: true,
    sleeper: true,
    layout: "cabin",
    comfort: 5,
    privacy: 5,
    price: 5,
    goodFor: ["Couples & families wanting privacy", "Special occasions", "Women travelling alone"],
    watchOut: ["Expensive, often close to a flight", "Only 1 coach per train"],
  },
  CC: {
    code: "CC",
    name: "AC Chair Car",
    tagline: "AC · seats (3+2)",
    plain: "Airline-style reclining seats with AC, five across. Made for day journeys of a few hours.",
    ac: true,
    bedding: false,
    sleeper: false,
    layout: "chair5",
    comfort: 3,
    privacy: 2,
    price: 2,
    goodFor: ["Day trips under ~8 hours", "Shatabdi & Vande Bharat trains"],
    watchOut: ["No berths, so you can't lie down", "Not suited to overnight travel"],
  },
  EC: {
    code: "EC",
    name: "Executive Chair Car",
    tagline: "AC · wide seats (2+2)",
    plain: "Wider, more reclining seats, only four across, with more legroom. Meals are usually included on premium trains.",
    ac: true,
    bedding: false,
    sleeper: false,
    layout: "chair4",
    comfort: 4,
    privacy: 3,
    price: 4,
    goodFor: ["Business trips", "Comfortable day travel"],
    watchOut: ["About 2× the price of CC"],
  },
  "2S": {
    code: "2S",
    name: "Second Sitting",
    tagline: "Non-AC · bench seats",
    plain: "Basic non-AC bench seating, six across. The cheapest reserved option for short daytime trips.",
    ac: false,
    bedding: false,
    sleeper: false,
    layout: "bench6",
    comfort: 1,
    privacy: 1,
    price: 1,
    goodFor: ["Short trips under ~4 hours", "Lowest fare"],
    watchOut: ["No AC, hard seats", "Crowded on busy routes"],
  },
};

export const BERTH_EXPLAINED: [string, string, string][] = [
  ["LB", "Lower berth", "Easiest to reach, and you can sit on it all day. Best for elderly travellers and families."],
  ["MB", "Middle berth", "Folds down at night. In the daytime it's folded and you sit on the lower berth."],
  ["UB", "Upper berth", "Most private, and you can sleep any time, but you have to climb a ladder."],
  ["SL", "Side lower", "Along the aisle. Two facing seats by day, one berth at night."],
  ["SU", "Side upper", "Above the side lower. Quiet and private, but shorter than the main berths."],
];

// ---- recommender ---------------------------------------------------------

export type Trip = "overnight" | "day";
export type Priority = "cheap" | "value" | "comfort" | "privacy";
export type Who = "solo" | "kids" | "elderly" | "group";
export type AcPref = "need" | "nice" | "no";

export type Answers = { trip: Trip; priority: Priority; who: Who; ac: AcPref; budget?: number };

export type ClassOption = { cls: ClassCode; fare?: number; avail?: Availability };

export type Recommendation = {
  cls: ClassCode;
  score: number;
  reasons: string[];
  cautions: string[];
  fare?: number;
  avail?: Availability;
};

export function recommendClasses(answers: Answers, options: ClassOption[]): Recommendation[] {
  const fares = options.map((o) => o.fare).filter((f): f is number => f !== undefined);
  const minFare = fares.length ? Math.min(...fares) : undefined;
  const priceK = { cheap: 16, value: 10, comfort: 3, privacy: 2 }[answers.priority];
  const recs = options.map(({ cls, fare, avail }) => {
    const g = CLASS_GUIDE[cls];
    const reasons: string[] = [];
    const cautions: string[] = [];
    let s = 50;

    // journey type
    if (answers.trip === "overnight") {
      if (g.sleeper) {
        s += 20;
        reasons.push("You can lie down and sleep");
      } else {
        s -= 35;
        cautions.push("Seats only, which is uncomfortable overnight");
      }
    } else if (!g.sleeper) {
      s += 10;
      reasons.push("Built for day journeys");
    }

    // priority
    const w = { cheap: [-14, 3, 0], value: [-9, 8, 1], comfort: [2, 10, 4], privacy: [2, 5, 12] }[answers.priority];
    s += g.price * w[0] + g.comfort * w[1] + g.privacy * w[2] - 40;
    // real fares: each doubling of price over the cheapest option costs points
    if (fare !== undefined && minFare) s -= Math.log2(fare / minFare) * priceK;
    if (answers.priority === "cheap" && g.price <= 2) reasons.push("One of the cheapest options");
    if (answers.priority === "comfort" && g.comfort >= 4) reasons.push("Among the most comfortable classes");
    if (answers.priority === "privacy" && g.privacy >= 4) reasons.push(g.code === "1A" ? "Private, lockable cabin" : "Curtained bays and fewer people");
    if (answers.priority === "value" && (cls === "3A" || cls === "CC" || cls === "3E")) {
      s += 6;
      reasons.push("Best balance of price and comfort");
    }

    // who is travelling
    if (answers.who === "elderly") {
      if (g.ac) s += 6;
      if (cls === "2A" || cls === "1A") {
        s += 10;
        reasons.push("Roomy and quiet for older travellers");
      }
      if (g.sleeper) reasons.push("Ask for lower berths (seniors get priority)");
      if (cls === "SL" || cls === "2S") {
        s -= 12;
        cautions.push("Can be crowded and hot for older travellers");
      }
    }
    if (answers.who === "kids") {
      if (g.bedding) {
        s += 6;
        reasons.push("Bedding is provided, so less to pack");
      }
      if (cls === "1A") reasons.push("Cabin keeps kids together and contained");
    }
    if (answers.who === "group" && (cls === "3A" || cls === "SL" || cls === "3E")) {
      s += 6;
      reasons.push("A 6–8 berth bay fits a group together");
    }

    // AC preference
    if (answers.ac === "need" && !g.ac) {
      s -= 40;
      cautions.push("No AC");
    } else if (answers.ac === "need" && g.ac) reasons.push("Air-conditioned");
    if (answers.ac === "no" && !g.ac) s += 10;
    if (answers.ac === "nice" && g.ac) s += 6;

    // budget
    if (answers.budget && fare !== undefined) {
      if (fare > answers.budget) {
        s -= 25 + Math.min(25, ((fare - answers.budget) / answers.budget) * 50);
        cautions.push(`Over your budget by ₹${Math.round(fare - answers.budget).toLocaleString("en-IN")}`);
      } else reasons.push("Within your budget");
    }

    // availability
    if (avail) {
      if (avail.kind === "AVL") {
        s += 8;
        reasons.push(`Seats available now (${avail.label})`);
      } else if (avail.kind === "RAC" || (avail.kind === "WL" && (avail.chance ?? 0) >= 70)) {
        s += 2;
        reasons.push(`${avail.label}: likely to confirm (${avail.chance}%)`);
      } else if (avail.kind === "WL") {
        s -= 12;
        cautions.push(`${avail.label}: only ${avail.chance}% chance to confirm`);
      } else if (!avail.bookable) {
        s -= 40;
        cautions.push(`Not bookable (${avail.label})`);
      }
    }

    return { cls, score: Math.round(s), reasons: reasons.slice(0, 4), cautions: cautions.slice(0, 3), fare, avail };
  });
  return recs.sort((a, b) => b.score - a.score);
}
