import { z } from "zod";
export * from "./view.ts";

const text = (n: number) => z.string().trim().max(n), name = (n = 80) => text(n).min(1, "Please give it a name."), id = z.string().min(1).max(64), minute = z.number().int().min(0).max(1440), quarter = minute.multipleOf(15);
export const date = z.iso.date();
const day = z.number().int().min(0).max(6), size = z.union([z.literal(1), z.literal(2), z.literal(3)]), sport = text(30).min(1);
const some = <T extends z.ZodType>(t: T, n: number) => z.array(t).max(n);
const unique = (l: unknown[]) => new Set(l).size === l.length;

export const FieldShape = z.object({
  name: name(), sports: some(sport, 12).min(1, "Say which sports the field takes.").refine(unique, "A sport is there twice."), size, lights: z.boolean(),
  hours: z.array(z.object({ from: quarter, to: quarter }).refine((h) => h.to > h.from, "The field must close after it opens.").nullable()).length(7),
  parts: z.number().int().min(1).max(4), most: z.number().min(1).max(168).nullable(),
  closed: some(z.object({ from: date, to: date, why: name(100) }).refine((c) => c.to >= c.from, "A closure must end after it starts."), 20),
});
export type FieldFacts = z.infer<typeof FieldShape>;
export const LeagueShape = z.object({
  name: name(), contact: text(80).default(""), email: z.union([z.email("That is not an email address."), z.literal("")]).default(""), group: text(30).default(""),
  players: z.number().int().min(0).max(100000).default(0), residents: z.number().int().min(0).max(100000).default(0),
}).refine((l) => l.residents <= l.players, "There can't be more residents than players.");
export type LeagueFacts = z.infer<typeof LeagueShape>;

export const WantShape = z.object({
  id: text(40).default(""), name: name(60), kind: z.enum(["practice", "game"]), sport, size, minutes: z.number().int().min(30).max(360).multipleOf(15), teams: z.number().int().min(1).max(60), each: z.number().int().min(1).max(60),
  days: some(day, 7).min(1, "Pick at least one day.").refine(unique), from: quarter, to: quarter, fields: some(id, 5).refine(unique), last: some(z.object({ field: id, day, from: quarter }), 60).default([]),
}).refine((w) => w.to - w.from >= w.minutes, "The hours are too short for the time you need.").refine((w) => w.kind === "game" ? w.teams >= 2 && w.each <= 60 : w.each <= 7, "Games need two teams or more. A team can practice at most seven times a week.");
export type WantFacts = z.infer<typeof WantShape>;
export const Ask = z.object({ wants: some(WantShape, 20), note: text(1000).default("") });

export const PolicyShape = z.object({
  groups: some(z.object({ id: text(30).min(1), name: name(100) }), 15).min(1).refine((g) => unique(g.map((x) => x.id))), by: z.enum(["residents", "players", "equal"]), cap: z.number().min(0.05).max(1).nullable(),
  tiers: z.object({ at: z.number().int().min(1).max(100000), part: z.number().min(0.05).max(0.95) }).nullable(), inSeason: some(sport, 12).nullable(), keep: z.boolean(), gamesFirst: z.boolean(),
});
const Info = z.object({ name: name(), from: date, to: date, dark: quarter, due: date }), fits = (s: { from: string; to: string }) => s.to > s.from && Date.parse(s.to) - Date.parse(s.from) <= 300 * 86400000, wrong = "A season must end after it starts, and can be 300 days long at most.";
export const NewSeason = Info.extend({ preset: text(30), policy: PolicyShape, copy: id.nullable().default(null) }).refine(fits, wrong);
const at = { field: id, day, from: quarter };
export const SeasonChange = z.discriminatedUnion("do", [
  Info.extend({ do: z.literal("info") }), z.object({ do: z.literal("policy"), preset: text(30), policy: PolicyShape }),
  z.object({ do: z.literal("move"), slot: id, ...at }), z.object({ do: z.literal("add"), want: id, ...at }), z.object({ do: z.literal("swap"), a: id, b: id }), z.object({ do: z.literal("lock"), slot: id, on: z.boolean() }), z.object({ do: z.literal("remove"), slot: id }),
  z.object({ do: z.literal("make") }), z.object({ do: z.literal("fill") }), z.object({ do: z.literal("clear") }),
  z.object({ do: z.literal("shut"), fields: some(id, 200).min(1, "Pick at least one field.").refine(unique), from: date, to: date, why: name(100) }), z.object({ do: z.literal("open"), shut: id }),
  z.object({ do: z.literal("makeup"), slot: id, date, to: z.object({ date, field: id, from: quarter }).nullable() }), z.object({ do: z.literal("makeups"), shut: id }),
]).refine((c) => c.do !== "info" || fits(c), wrong).refine((c) => c.do !== "shut" || (c.to >= c.from), "The last day can't be before the first.");
export type SeasonChange = z.infer<typeof SeasonChange>;
export const DepartmentShape = z.object({ contact: text(200), appealDays: z.number().int().min(1).max(60) });

const team = z.object({ id, name: name(60), division: name(40), coach: text(60).default("") });
export const GamesChange = z.discriminatedUnion("do", [
  z.object({ do: z.literal("draw"), teams: some(team, 80).min(2, "Add two teams or more.").refine((t) => unique(t.map((x) => x.id))).refine((t) => unique(t.map((x) => `${x.division}/${x.name}`.toLowerCase())), "Two teams in one division have the same name."), each: z.number().int().min(1).max(40) }),
  z.object({ do: z.literal("again") }), z.object({ do: z.literal("move"), game: id, spot: text(100).nullable() }),
  z.object({ do: z.literal("refs"), refs: some(z.object({ id, name: name(60) }), 100).refine((r) => unique(r.map((x) => x.id))), need: z.number().int().min(1).max(4) }), z.object({ do: z.literal("drop") }),
]);
export type GamesChange = z.infer<typeof GamesChange>;
