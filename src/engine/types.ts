// All times are minutes after midnight. Days are 0 for Sunday to 6 for Saturday. Dates are "2027-03-01".
export type Span = { from: number; to: number };
export type Closure = { from: string; to: string; why: string };
/** Small, middle or full. A field takes requests of its own size and smaller. */
export type Size = 1 | 2 | 3;
export type Field = {
  id: string; name: string; sports: string[]; size: Size; lights: boolean;
  /** When it can be used, for each day of the week. */ hours: (Span | null)[];
  /** How many groups can practice side by side. A game takes the whole field. */ parts: number;
  /** The most hours a week, so the grass can rest. */ most: number | null; closed: Closure[];
};
export type League = { id: string; name: string; /** Priority group of the policy. */ group: string; players: number; residents: number };
export type Place = { field: string; day: number; from: number };
/** A request for the same places every week of the season. */
export type Want = {
  id: string; league: string; name: string; kind: "practice" | "game"; sport: string; size: Size; minutes: number;
  teams: number; /** Times a week for each team. A game counts once for two teams, so for games this is the number of games. */ each: number;
  days: number[]; from: number; to: number; /** Fields they would like most. */ fields: string[]; /** Last season's places. */ last: Place[];
};
export type Policy = {
  groups: { id: string; name: string }[]; by: "residents" | "players" | "equal";
  /** The most one league may hold, as a part of all hours. */ cap: number | null;
  /** Large leagues share one part of the hours, the others share the rest. */ tiers: { at: number; part: number } | null;
  /** Sports in season. Requests for other sports wait until everybody else has been served. Null when the policy has no such rule. */ inSeason: string[] | null;
  keep: boolean; gamesFirst: boolean;
};
export type Season = { from: string; to: string; /** Fields without lights must be empty from here on. */ dark: number };
export type Slot = Place & { id: string; want: string; league: string; to: number; /** Parts of the field it takes: first part and how many. */ part: number; parts: number; locked?: boolean };
export type Share = { league: string; asked: number; /** What the policy gives, in hours a week, never more than asked. */ share: number; /** The policy's limit. */ limit: number; given: number };
export type Miss = { want: string; missing: number; why: "sport" | "hours" | "limit" | "full" | "days"; /** Leagues that hold the places it asked for. */ holders: string[]; /** Free places near what was asked. */ offers: Place[] };
export type Town = { fields: Field[]; leagues: League[]; wants: Want[]; policy: Policy; season: Season };
export type Plan = { slots: Slot[]; shares: Share[]; misses: Miss[]; /** Usable hours a week. */ hours: number };
export const STEP = 15;
/** Requests of one league that wait for the others are counted apart from the rest. */
export const offSeason = (w: Pick<Want, "sport">, p: Policy) => p.inSeason !== null && !p.inSeason.includes(w.sport);
export const claimOf = (w: Want, p: Policy) => (offSeason(w, p) ? `${w.league}~` : w.league);
export const count = (w: Want) => (w.kind === "game" ? w.each : w.teams * w.each);
export const hours = (w: Want) => (count(w) * w.minutes) / 60;
