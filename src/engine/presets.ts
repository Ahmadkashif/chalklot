import type { Policy } from "./types.ts";
/** Policies that cities have published. Read on the day given, from the city's own document. */
export type Preset = { id: string; city: string; title: string; link: string; dated: string; read: string; policy: Policy; /** What the document says. */ says: string[]; /** What we decided where the document leaves it open, or what the program doesn't do. */ ours: string[] };
const g = (list: Record<string, string>) => Object.entries(list).map(([id, name]) => ({ id, name }));
export const PRESETS: Preset[] = [
  {
    id: "santa-clarita", city: "Santa Clarita, California", title: "Athletic Field Allocation Policy", dated: "2018", read: "2026-12-31",
    link: "https://santaclarita.gov/wp-content/uploads/sites/42/migration/Field%20Allocation%20Policy-final-jj-9-28-18.pdf",
    policy: { groups: g({ city: "City programs", a: "A: agreement with the city", b: "B: local nonprofit youth, 75% residents or more", c: "C: local nonprofit youth, under 75% residents", d: "D: nonprofit schools", other: "Everybody else" }), by: "residents", cap: 0.5, tiers: { at: 500, part: 0.5 }, inSeason: [], keep: false, gamesFirst: false },
    says: ["City programs come first, then groups A to D.", "Hours are shared by the number of city residents in each organization.", "Organizations with 500 participants or more share half of the hours. Smaller ones share the other half.", "No organization gets more than 50% of the field time.", "Sports in season come first: soccer, football and cross country in fall, baseball, softball, rugby, lacrosse and volleyball in spring."],
    ours: ["The city draws the order in which organizations pick their fields. Chalklot places everybody at once.", "Hours that nobody in a tier needs go to the others."],
  },
  {
    id: "sacramento", city: "Sacramento, California", title: "Field Allocation Guidelines", dated: "September 2024", read: "2026-12-31",
    link: "https://www.cityofsacramento.gov/content/dam/portal/ypce/Permits/YPCE%20Field%20Allocation%20Guidelines%203.4.25%20(Final).pdf",
    policy: { groups: g({ city: "City programs", agreement: "Priority agreement holders", youth: "Nonprofit youth", adult: "Nonprofit adult", profit: "For profit" }), by: "players", cap: null, tiers: null, inSeason: [], keep: true, gamesFirst: true },
    says: ["City programs and maintenance come first.", "The city weighs these: a priority agreement, two years or more of use, sports in season, nonprofit before for profit, youth before adult, the number of people served, and youth games before practices."],
    ours: ["The document lists what counts, but doesn't rank it. The order of the groups here is ours.", "Shares follow the number of players.", "The city can also weigh other questions of fairness. That stays with you."],
  },
  {
    id: "las-vegas", city: "Las Vegas, Nevada", title: "Athletic Field Use Policies Handbook, Allocations", dated: "August 1, 2026", read: "2026-12-31",
    link: "https://files.lasvegasnevada.gov/parks-recreation/Athletic_Fields/Allocations-Policy-Handbook-Aug-1-2026.pdf",
    policy: { groups: g({ city: "City programs", partner: "Joint use contracts and partnerships", past: "Historical use", youth: "Nonprofit youth", adult: "Nonprofit adult", cyouth: "Commercial youth", cadult: "Commercial adult", single: "Individual users" }), by: "players", cap: null, tiers: null, inSeason: null, keep: true, gamesFirst: false },
    says: ["Fields are granted in this order of eight groups.", "An organization whose nonprofit status is not verified counts as commercial."],
    ours: ["The document doesn't say how to share hours inside a group. We share by the number of players."],
  },
  {
    id: "own", city: "Your own", title: "A plain start", link: "", dated: "", read: "",
    policy: { groups: g({ city: "Our own programs", youth: "Local youth leagues", adult: "Local adult leagues", other: "Everybody else" }), by: "residents", cap: 0.5, tiers: null, inSeason: null, keep: true, gamesFirst: true },
    says: [], ours: ["Change the groups, the shares and the limit until they say what your policy says."],
  },
];
