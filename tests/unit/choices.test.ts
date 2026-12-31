// Every policy and every sport a department can pick, each with an ordinary season.
import { expect, test } from "vitest";
import { startPolicy } from "@/client/policy-form";
import { SPORTS } from "@/client/paste";
import { check } from "@/engine/check";
import { makePlan } from "@/engine/plan";
import { PRESETS } from "@/engine/presets";
import type { Field, League, Policy, Town, Want } from "@/engine/types";

const hours = Array.from({ length: 7 }, () => ({ from: 960, to: 1260 })), season = { from: "2027-03-01", to: "2027-05-30", dark: 1170 };
const field = (id: string, sports: string[]): Field => ({ id, name: id, sports, size: 3, lights: true, hours, parts: 1, most: null, closed: [] });
const want = (l: League, sport: string, teams: number): Want => ({ id: `w-${l.id}`, league: l.id, name: "Practice", kind: "practice", sport, size: 3, minutes: 60, teams, each: 1, days: [1, 2, 3, 4, 5], from: 960, to: 1260, fields: [], last: [] });
const league = (group: string, n = 100, id = group): League => ({ id, name: id, group, players: n, residents: n });
/** Two fields for five hours on five evenings: 50 places a week. */
function run(policy: Policy, leagues: League[], teams: number, sportOf = (_: League) => "Soccer") {
  const t: Town = { fields: [field("f1", ["Soccer", "Rugby"]), field("f2", ["Soccer", "Rugby"])], leagues, wants: leagues.map((l) => want(l, sportOf(l), teams)), policy, season }, p = makePlan(t);
  expect(check(t, p.slots, new Map(p.shares.map((s) => [s.league, s.limit])))).toEqual([]);
  return Object.fromEntries(p.shares.map((s) => [s.league, s.given]));
}
for (const preset of PRESETS) test(`${preset.city}: the groups are served in the order the policy gives`, () => {
  const policy = { ...startPolicy(preset.id, ["Soccer"]), tiers: null }, ids = policy.groups.map((g) => g.id), got = run(policy, [...ids].reverse().map((g) => league(g)), 20);
  // 50 places, 20 for each league: the first two get all, the third gets 10, the rest nothing.
  expect(ids.map((g) => got[g])).toEqual(ids.map((_, i) => [20, 20, 10][i] ?? 0));
});
for (const preset of PRESETS) test(`${preset.city}: inside one group the hours follow what the policy says`, () => {
  const policy = { ...startPolicy(preset.id, ["Soccer"]), tiers: null, cap: null }, g = policy.groups[1].id, many = { ...league(g, 400, "large"), residents: 100 }, few = { ...league(g, 100, "local"), residents: 100 };
  const got = run(policy, [many, few], 45), part = got.large / (got.large + got.local); expect(got.large + got.local).toBe(50); expect(Math.abs(part - (policy.by === "residents" ? 0.5 : 0.8))).toBeLessThan(0.03);
});
for (const preset of PRESETS) test(`${preset.city}: nobody passes the limit, if the policy has one`, () => {
  const policy = startPolicy(preset.id, ["Soccer"]), got = run(policy, [league(policy.groups[1].id, 600)], 60); expect(got[policy.groups[1].id]).toBe(policy.cap === null ? 50 : 35); // Half of all 70 open hours, weekends too.
});
test("Santa Clarita: large and small organizations share half each", () => {
  const policy = startPolicy("santa-clarita", ["Soccer"]), got = run(policy, [league("b", 1800, "large"), league("b", 100, "small")], 60); expect(got).toEqual({ large: 25, small: 25 });
});
for (const preset of PRESETS.filter((p) => p.policy.inSeason)) test(`${preset.city}: a sport in season comes before one that isn't, whatever the group`, () => {
  const policy = { ...startPolicy(preset.id, ["Soccer", "Rugby"]), tiers: null, cap: null, inSeason: ["Rugby"] }, [a, b] = policy.groups.slice(1, 3).map((g) => league(g.id)), got = run(policy, [a, b], 40, (l) => (l === b ? "Rugby" : "Soccer")); expect([got[b.id], got[a.id]]).toEqual([40, 10]);
});
for (const sport of SPORTS) test(`${sport} goes only on a field for it`, () => {
  const l = league("youth"), other = SPORTS[(SPORTS.indexOf(sport) + 1) % SPORTS.length], t: Town = { fields: [field("no", [other]), field("yes", [sport])], leagues: [l], wants: [want(l, sport, 8)], policy: startPolicy("own", [sport]), season: { ...season }, }, p = makePlan({ ...t, policy: { ...t.policy, cap: null } });
  expect(p.slots.map((s) => s.field)).toEqual(Array(8).fill("yes"));
});
