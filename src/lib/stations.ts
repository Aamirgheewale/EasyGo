import { hashStr } from "./rng";

export type Station = { code: string; name: string; city: string; state: string };

const RAW: [string, string, string, string][] = [
  ["NDLS", "New Delhi", "Delhi", "Delhi"],
  ["NZM", "Hazrat Nizamuddin", "Delhi", "Delhi"],
  ["DLI", "Old Delhi", "Delhi", "Delhi"],
  ["ANVT", "Anand Vihar Terminal", "Delhi", "Delhi"],
  ["CSMT", "Mumbai CSMT", "Mumbai", "Maharashtra"],
  ["MMCT", "Mumbai Central", "Mumbai", "Maharashtra"],
  ["BDTS", "Bandra Terminus", "Mumbai", "Maharashtra"],
  ["LTT", "Lokmanya Tilak Terminus", "Mumbai", "Maharashtra"],
  ["KYN", "Kalyan Junction", "Mumbai", "Maharashtra"],
  ["PNVL", "Panvel", "Navi Mumbai", "Maharashtra"],
  ["PUNE", "Pune Junction", "Pune", "Maharashtra"],
  ["NK", "Nashik Road", "Nashik", "Maharashtra"],
  ["BSL", "Bhusaval Junction", "Bhusaval", "Maharashtra"],
  ["NGP", "Nagpur Junction", "Nagpur", "Maharashtra"],
  ["SUR", "Solapur Junction", "Solapur", "Maharashtra"],
  ["MRJ", "Miraj Junction", "Miraj", "Maharashtra"],
  ["RN", "Ratnagiri", "Ratnagiri", "Maharashtra"],
  ["ADI", "Ahmedabad Junction", "Ahmedabad", "Gujarat"],
  ["BRC", "Vadodara Junction", "Vadodara", "Gujarat"],
  ["ST", "Surat", "Surat", "Gujarat"],
  ["KOTA", "Kota Junction", "Kota", "Rajasthan"],
  ["SWM", "Sawai Madhopur", "Sawai Madhopur", "Rajasthan"],
  ["JP", "Jaipur Junction", "Jaipur", "Rajasthan"],
  ["AII", "Ajmer Junction", "Ajmer", "Rajasthan"],
  ["JU", "Jodhpur Junction", "Jodhpur", "Rajasthan"],
  ["ABR", "Abu Road", "Mount Abu", "Rajasthan"],
  ["RTM", "Ratlam Junction", "Ratlam", "Madhya Pradesh"],
  ["BPL", "Bhopal Junction", "Bhopal", "Madhya Pradesh"],
  ["ET", "Itarsi Junction", "Itarsi", "Madhya Pradesh"],
  ["GWL", "Gwalior Junction", "Gwalior", "Madhya Pradesh"],
  ["VGLJ", "Jhansi Junction", "Jhansi", "Uttar Pradesh"],
  ["AGC", "Agra Cantt", "Agra", "Uttar Pradesh"],
  ["MTJ", "Mathura Junction", "Mathura", "Uttar Pradesh"],
  ["CNB", "Kanpur Central", "Kanpur", "Uttar Pradesh"],
  ["LKO", "Lucknow Charbagh", "Lucknow", "Uttar Pradesh"],
  ["PRYJ", "Prayagraj Junction", "Prayagraj", "Uttar Pradesh"],
  ["DDU", "Pt. DD Upadhyaya Junction", "Mughalsarai", "Uttar Pradesh"],
  ["BSB", "Varanasi Junction", "Varanasi", "Uttar Pradesh"],
  ["PNBE", "Patna Junction", "Patna", "Bihar"],
  ["DHN", "Dhanbad Junction", "Dhanbad", "Jharkhand"],
  ["ASN", "Asansol Junction", "Asansol", "West Bengal"],
  ["HWH", "Howrah Junction", "Kolkata", "West Bengal"],
  ["SDAH", "Sealdah", "Kolkata", "West Bengal"],
  ["NJP", "New Jalpaiguri", "Siliguri", "West Bengal"],
  ["GHY", "Guwahati", "Guwahati", "Assam"],
  ["BBS", "Bhubaneswar", "Bhubaneswar", "Odisha"],
  ["VSKP", "Visakhapatnam", "Visakhapatnam", "Andhra Pradesh"],
  ["BZA", "Vijayawada Junction", "Vijayawada", "Andhra Pradesh"],
  ["GTL", "Guntakal Junction", "Guntakal", "Andhra Pradesh"],
  ["SC", "Secunderabad Junction", "Hyderabad", "Telangana"],
  ["HYB", "Hyderabad Deccan", "Hyderabad", "Telangana"],
  ["KCG", "Kacheguda", "Hyderabad", "Telangana"],
  ["KLBG", "Kalaburagi", "Kalaburagi", "Karnataka"],
  ["RC", "Raichur", "Raichur", "Karnataka"],
  ["HBL", "Hubballi Junction", "Hubballi", "Karnataka"],
  ["SBC", "KSR Bengaluru", "Bengaluru", "Karnataka"],
  ["YPR", "Yesvantpur Junction", "Bengaluru", "Karnataka"],
  ["MYS", "Mysuru Junction", "Mysuru", "Karnataka"],
  ["MAQ", "Mangaluru Junction", "Mangaluru", "Karnataka"],
  ["MAS", "Chennai Central", "Chennai", "Tamil Nadu"],
  ["MS", "Chennai Egmore", "Chennai", "Tamil Nadu"],
  ["KPD", "Katpadi Junction", "Vellore", "Tamil Nadu"],
  ["SA", "Salem Junction", "Salem", "Tamil Nadu"],
  ["ED", "Erode Junction", "Erode", "Tamil Nadu"],
  ["CBE", "Coimbatore Junction", "Coimbatore", "Tamil Nadu"],
  ["TPJ", "Tiruchchirappalli Junction", "Tiruchirappalli", "Tamil Nadu"],
  ["MDU", "Madurai Junction", "Madurai", "Tamil Nadu"],
  ["ERS", "Ernakulam Junction", "Kochi", "Kerala"],
  ["TVC", "Thiruvananthapuram Central", "Thiruvananthapuram", "Kerala"],
  ["MAO", "Madgaon", "Goa", "Goa"],
  ["KRMI", "Karmali", "Goa", "Goa"],
  ["UMB", "Ambala Cantt", "Ambala", "Haryana"],
  ["CDG", "Chandigarh", "Chandigarh", "Chandigarh"],
  ["LDH", "Ludhiana Junction", "Ludhiana", "Punjab"],
  ["JUC", "Jalandhar City", "Jalandhar", "Punjab"],
  ["ASR", "Amritsar Junction", "Amritsar", "Punjab"],
  ["JAT", "Jammu Tawi", "Jammu", "Jammu & Kashmir"],
];

export const STATIONS: Station[] = RAW.map(([code, name, city, state]) => ({ code, name, city, state }));

const BY_CODE = new Map(STATIONS.map((s) => [s.code, s]));

export function getStation(code: string | null | undefined): Station | undefined {
  return code ? BY_CODE.get(code.toUpperCase()) : undefined;
}

export function stationLabel(code: string): string {
  const s = getStation(code);
  return s ? `${s.name} (${s.code})` : code;
}

/** Stations in the same city (e.g. all Mumbai terminals). */
export function cityStations(code: string): string[] {
  const s = getStation(code);
  if (!s) return [code];
  return STATIONS.filter((x) => x.city === s.city).map((x) => x.code);
}

/** Number of platforms at a station (deterministic mock). */
export function platformCount(code: string): number {
  return 3 + (hashStr("pf" + code) % 14);
}

export function searchStations(q: string, limit = 8): Station[] {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  const scored: [number, Station][] = [];
  for (const s of STATIONS) {
    const code = s.code.toLowerCase();
    const name = s.name.toLowerCase();
    const city = s.city.toLowerCase();
    let score = -1;
    if (code === query) score = 100;
    else if (city === query) score = 90;
    else if (code.startsWith(query)) score = 80;
    else if (name.startsWith(query) || city.startsWith(query)) score = 70;
    else if (name.split(/\s+/).some((w) => w.startsWith(query))) score = 60;
    else if (name.includes(query) || city.includes(query) || s.state.toLowerCase().startsWith(query)) score = 40;
    if (score >= 0) scored.push([score + (POPULAR_STATIONS.includes(s.code) ? 5 : 0), s]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).slice(0, limit).map((x) => x[1]);
}

export const POPULAR_STATIONS = ["NDLS", "CSMT", "MMCT", "SBC", "MAS", "HWH", "SC", "PUNE", "ADI", "JP", "LKO", "MAO"];
