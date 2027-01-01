// Shapes and words that the browser and the server share. No database and no zod here.
import type { Day, Move, Shut } from "../engine/calendar.ts";
import type { Fault } from "../engine/check.ts";
import type { Game, Ref, Team } from "../engine/games.ts";
import type { Field, League, Miss, Place, Policy, Share, Size, Slot, Town, Want } from "../engine/types.ts";

export type Department = { contact: string; appealDays: number };
export type LeagueRow = League & { contact: string; email: string };
/** `drop` holds the leagues that are out of this season. */
export type SeasonDoc = { name: string; from: string; to: string; dark: number; due: string; preset: string; policy: Policy; slots: Slot[]; shut: (Shut & { by: string; at: string })[]; moves: Move[] };
export type Answer = { number: number; ok: boolean; text: string; by: string; at: string; reply: string; replyBy: string; replyAt: string };
export type GamesDoc = { teams: Team[]; each: number; games: Game[]; refs: Ref[]; need: number; by: Record<string, string[]>; at: string };
export type Entry = { id: string; league: string; wants: Want[]; note: string; askedAt: string | null; askedBy: string; answer: Answer | null; games: GamesDoc | null };
export type Approval = { id: string; number: number; by: string; at: string; reason: string; faults: string[]; sentAt: string | null; appealBy: string | null };
export type Frozen = { doc: SeasonDoc; town: Town; slots: Slot[]; shares: Share[]; misses: Miss[] };
export type SeasonView = {
  id: string; version: number; doc: SeasonDoc; fields: Field[]; leagues: LeagueRow[]; entries: Entry[]; shares: Share[]; misses: Miss[]; hours: number; faults: Fault[];
  approved: Approval | null; /** Nothing has changed since the approval. */ same: boolean; undo: string | null; steps: { label: string; by: string; at: string; undone: boolean }[];
};
export type { Day, Fault, Field, Game, League, Miss, Move, Place, Policy, Ref, Share, Shut, Size, Slot, Team, Town, Want };

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], WEEK = [1, 2, 3, 4, 5, 6, 0];
export const SIZES: Record<Size, string> = { 1: "Small", 2: "Middle", 3: "Full" };
export function clock(t: number) { const h = Math.floor(t / 60) % 24, m = t % 60; return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`; }
export function span(from: number, to: number) { const a = clock(from), b = clock(to); return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} to ${b}` : `${a} to ${b}`; }
export const dateText = (d: string, year = true) => new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
export const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");
export const hoursText = (n: number) => `${num(n)} ${num(n) === "1" ? "hour" : "hours"}`;
export const list = (l: string[]) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
export const dayList = (d: number[]) => { const w = WEEK.filter((x) => d.includes(x)); return w.length === 7 ? "any day" : w.join() === "1,2,3,4,5" ? "weekdays" : w.join() === "6,0" ? "weekends" : list(w.map((x) => SHORT[x])); };
export const placeText = (p: Place, fields: Pick<Field, "id" | "name">[]) => `${DAYS[p.day]} at ${clock(p.from)} on ${fields.find((f) => f.id === p.field)?.name ?? "a field that was removed"}`;
export const wantText = (w: Want) => `${w.kind === "game" ? `${w.each} ${w.each === 1 ? "game" : "games"} a week` : `${w.teams} ${w.teams === 1 ? "team" : "teams"}, ${w.each === 1 ? "once" : w.each === 2 ? "twice" : `${w.each} times`} a week`}, ${w.minutes} minutes, ${dayList(w.days)} from ${span(w.from, w.to)}`;

/** Why a request was not met, in words a league can read. */
export function missText(m: Miss, t: Pick<Town, "fields" | "leagues" | "wants" | "policy">): string {
  const w = t.wants.find((x) => x.id === m.want)!, sport = w.sport.toLowerCase(), names = m.holders.map((h) => t.leagues.find((l) => l.id === h)?.name ?? "").filter(Boolean);
  switch (m.why) {
    case "sport": return `No field takes ${sport} at ${SIZES[w.size].toLowerCase()} size.`;
    case "hours": return `No field for ${sport} is open for ${w.minutes} minutes in the days and hours asked for.`;
    case "limit": return `The policy lets one league hold ${Math.round((t.policy.cap ?? 1) * 100)}% of the hours, and this league has reached that.`;
    case "days": return "Each team can have one time a day, and the days asked for are used up.";
    case "full": return `Every field for ${sport} is taken or resting in the days and hours asked for.${names.length ? ` ${names.length > 4 ? `${names.length} other leagues hold` : `${list(names)} ${names.length === 1 ? "holds" : "hold"}`} the places.` : ""}`;
  }
}
/** Where a league stands against its share. */
export const shareText = (s: Share) => (s.asked === 0 ? "Asked for nothing" : s.given >= s.asked - 0.01 ? "Got all it asked for" : s.given >= s.share - 0.01 ? "Got its full share" : `${hoursText(s.share - s.given)} below its share`);
/** What the plan depends on. When it differs from the approved one, the approval no longer covers it. */
export const planPart = (f: { fields: Field[]; doc: SeasonDoc; wants: Want[] }) => JSON.stringify([f.doc.from, f.doc.to, f.doc.dark, f.doc.policy, f.doc.slots.map(({ locked: _, id: __, ...s }) => JSON.stringify(s)).sort(), f.fields.map((x) => JSON.stringify(x)).sort(), f.wants.map((w) => JSON.stringify(w)).sort()]);
export const COLORS = 12;
