import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "../../src/engine/check.ts";
import { checkGames, drawGames, fairness, rounds, spots, type Team } from "../../src/engine/games.ts";
import { days, freeFor, plus } from "../../src/engine/calendar.ts";
import { giveRefs } from "../../src/engine/games.ts";
import { makePlan } from "../../src/engine/plan.ts";
import { byPolicy, pour } from "../../src/engine/shares.ts";
import { count, type Field, type League, type Policy, type Town, type Want } from "../../src/engine/types.ts";

const all = (from = 960, to = 1260) => Array.from({ length: 7 }, () => ({ from, to }));
const field = (id: string, o: Partial<Field> = {}): Field => ({ id, name: `Field ${id}`, sports: ["Soccer"], size: 3, lights: true, hours: all(), parts: 1, most: null, closed: [], ...o });
const league = (id: string, group: string, n: number, residents = n): League => ({ id, name: `League ${id}`, group, players: n, residents });
const want = (id: string, l: string, o: Partial<Want> = {}): Want => ({ id, league: l, name: `Request ${id}`, kind: "practice", sport: "Soccer", size: 3, minutes: 60, teams: 1, each: 1, days: [1, 2, 3, 4, 5], from: 960, to: 1260, fields: [], last: [], ...o });
const policy = (o: Partial<Policy> = {}): Policy => ({ groups: [{ id: "a", name: "A" }, { id: "b", name: "B" }], by: "players", cap: null, tiers: null, inSeason: null, keep: false, gamesFirst: false, ...o });
const season = { from: "2027-03-01", to: "2027-05-30", dark: 1170 };
const town = (o: Partial<Town>): Town => ({ fields: [field("1")], leagues: [league("x", "a", 100)], wants: [], policy: policy(), season, ...o });

test("the worked example in Santa Clarita's policy comes out as printed", () => {
  // 2,000 hours, half for the large leagues. Teams of 750 and 900 residents share 1,000 hours: 45% and 55%.
  const got = byPolicy(2000, policy({ by: "residents", tiers: { at: 500, part: 0.5 }, cap: 0.5 }), [{ id: "A", group: "a", weight: 750, players: 750, asked: 5000 }, { id: "B", group: "a", weight: 900, players: 900, asked: 5000 }, { id: "C", group: "a", weight: 100, players: 100, asked: 5000 }]);
  assert.equal(Math.round(got.get("A")! / 10), 45); assert.equal(Math.round(got.get("B")! / 10), 55); assert.equal(Math.round(got.get("C")!), 1000);
});
test("hours that one league doesn't need go to the others", () => {
  const got = pour(100, [{ id: "a", weight: 1, most: 10 }, { id: "b", weight: 1, most: 100 }, { id: "c", weight: 2, most: 100 }]); assert.deepEqual([...got.values()].map(Math.round), [10, 30, 60]);
});
test("a free weekend nobody asked for changes no share: hours follow the players on the evenings that are wanted", () => {
  const p = makePlan(town({ fields: [field("1")], leagues: [league("x", "youth", 400), league("y", "youth", 100)], wants: [want("1", "x", { teams: 40 }), want("2", "y", { teams: 40 })] })), [x, y] = ["x", "y"].map((l) => p.shares.find((s) => s.league === l)!);
  assert.ok(Math.abs(x.share / y.share - 4) < 0.05, `${x.share} and ${y.share}`); assert.ok(x.given / y.given >= 3, `${x.given} and ${y.given}`); assert.ok(x.share + y.share <= 25);
});
test("the first group is served before the second", () => {
  const t = town({ leagues: [league("y", "b", 900), league("x", "a", 100)], wants: [want("1", "x", { teams: 20 }), want("2", "y", { teams: 20 })] }), p = makePlan(t);
  assert.equal(p.slots.filter((s) => s.league === "x").length, 20); assert.equal(p.slots.filter((s) => s.league === "y").length, 5);
  const m = p.misses.find((x) => x.want === "2")!; assert.equal(m.missing, 15); assert.equal(m.why, "full"); assert.deepEqual(m.holders, ["x"]);
});
test("in one group the hours follow the number of players", () => {
  const p = makePlan(town({ leagues: [league("x", "a", 300), league("y", "a", 100)], wants: [want("1", "x", { teams: 40 }), want("2", "y", { teams: 40 })] }));
  const n = (l: string) => p.slots.filter((s) => s.league === l).length; assert.equal(n("x") + n("y"), 25); assert.ok(Math.abs(n("x") - 18.75) <= 1);
});
test("nobody goes over the limit, and the reason says so", () => {
  const p = makePlan(town({ policy: policy({ cap: 0.4 }), wants: [want("1", "x", { teams: 40 })] })); assert.equal(p.slots.length, 14); assert.equal(p.misses[0].why, "limit");
});
test("a field without lights is empty after dark, and a closed one all season", () => {
  const p = makePlan(town({ fields: [field("1", { lights: false }), field("2", { closed: [{ from: "2027-01-01", to: "2027-12-31", why: "New grass" }] })], wants: [want("1", "x", { teams: 40 })] }));
  assert.ok(p.slots.length > 0); assert.ok(p.slots.every((s) => s.field === "1" && s.to <= 1170));
});
test("grass gets its rest", () => { const p = makePlan(town({ fields: [field("1", { most: 7 })], wants: [want("1", "x", { teams: 40 })] })); assert.equal(p.slots.length, 7); });
test("two practices fit side by side, a game takes the whole field", () => {
  const p = makePlan(town({ fields: [field("1", { parts: 2, hours: [null, { from: 960, to: 1020 }, null, null, null, null, { from: 540, to: 600 }] })], wants: [want("1", "x", { teams: 2 }), want("2", "x", { kind: "game", each: 1, teams: 4, days: [6], from: 540, to: 600 })] }));
  assert.equal(p.slots.filter((s) => s.want === "1").length, 2); assert.equal(p.slots.find((s) => s.want === "2")!.parts, 2); assert.equal(p.misses.length, 0);
});
test("last season's place comes back when the policy keeps it", () => {
  const w = want("1", "x", { last: [{ field: "2", day: 3, from: 1095 }] }), p = makePlan(town({ fields: [field("1"), field("2")], wants: [w], policy: policy({ keep: true }) })); assert.deepEqual([p.slots[0].field, p.slots[0].day, p.slots[0].from], ["2", 3, 1095]);
});
test("somebody with a choice makes room for somebody without", () => {
  const p = makePlan(town({ fields: [field("1", { hours: all(960, 1020) })], wants: [want("1", "x", { teams: 1, days: [1, 2], fields: ["1"] }), want("2", "x", { days: [1] })] })); assert.equal(p.misses.length, 0);
});
test("two short gaps become one place: three practices fit in an evening of five hours", () => {
  const p = makePlan(town({ fields: [field("1", { parts: 2 })], wants: [want("1", "x", { teams: 6, minutes: 90, days: [2] })] })); assert.equal(p.slots.length, 6); assert.equal(p.misses.length, 0);
  // Two evenings with a dent in the middle: the locked one stays where it is.
  const lock = { id: "s1", want: "1", league: "x", field: "1", day: 2, from: 1020, to: 1110, part: 0, parts: 1, locked: true }, q = makePlan(town({ fields: [field("1", { parts: 1 })], wants: [want("1", "x", { teams: 3, minutes: 90, days: [2] })] }), [lock]);
  assert.equal(q.slots.find((s) => s.id === "s1")!.from, 1020); assert.equal(q.slots.length, 2);
});
test("a locked place stays, and the plan goes around it", () => {
  const t = town({ wants: [want("1", "x", { teams: 3 }), want("2", "x")] }), p = makePlan(t, [{ id: "s7", want: "2", league: "x", field: "1", day: 2, from: 990, to: 1050, part: 0, parts: 1, locked: true }]);
  assert.ok(p.slots.some((s) => s.id === "s7" && s.from === 990 && s.locked)); assert.equal(p.slots.length, 4); assert.equal(new Set(p.slots.map((s) => s.id)).size, 4);
});
test("a request for a sport without a field, or outside the hours, says why", () => {
  const p = makePlan(town({ wants: [want("1", "x", { sport: "Cricket" }), want("2", "x", { from: 400, to: 500 })] })); assert.deepEqual(p.misses.map((m) => m.why), ["sport", "hours"]); assert.ok(p.misses[1].offers.length === 0 || p.misses[1].offers[0].from >= 960);
});
test("sports in season come first, whatever the group", () => {
  const f = [field("1", { sports: ["Soccer", "Baseball"] })], p = makePlan(town({ fields: f, leagues: [league("x", "a", 100), league("y", "b", 100)], policy: policy({ inSeason: ["Baseball"] }), wants: [want("1", "x", { teams: 20 }), want("2", "y", { teams: 20, sport: "Baseball" })] }));
  assert.equal(p.slots.filter((s) => s.league === "y").length, 20); assert.equal(p.slots.filter((s) => s.league === "x").length, 5);
});
test("looking at a plan changes nothing in it", () => {
  const t = town({ wants: [want("1", "x", { teams: 30 })] }), p = makePlan(t), q = makePlan(t, p.slots.slice(1), true); assert.deepEqual(q.slots, p.slots.slice(1)); assert.equal(q.misses[0].missing, 6); assert.equal(q.misses[0].offers.length > 0, true);
});
test("a reason for no is true: without it the request fits", () => {
  const f = [field("1", { hours: all(960, 1020) })], w = [want("1", "x", { days: [1] }), want("2", "y", { days: [1] })], leagues = [league("x", "a", 100), league("y", "b", 100)], base = town({ fields: f, leagues, wants: w }), m = makePlan(base).misses[0];
  assert.deepEqual([m.want, m.why, m.holders], ["2", "full", ["x"]]); assert.equal(makePlan({ ...base, wants: [w[1]] }).misses.length, 0);
  const cap = town({ policy: policy({ cap: 0.1 }), wants: [want("1", "x", { teams: 5 })] }); assert.equal(makePlan(cap).misses[0].why, "limit"); assert.equal(makePlan({ ...cap, policy: policy() }).misses.length, 0);
});

const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
test("300 made-up towns: no clash, nothing in the dark, no limit broken, the same plan twice", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = seeded(seed), n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)), one = <T>(l: T[]) => l[n(0, l.length - 1)], sports = ["Soccer", "Baseball", "Lacrosse"];
    const fields = Array.from({ length: n(1, 6) }, (_, i) => field(`${i}`, { sports: sports.filter(() => r() < 0.6), size: n(1, 3) as 1 | 2 | 3, lights: r() < 0.5, parts: n(1, 3), most: r() < 0.3 ? n(5, 25) : null, hours: Array.from({ length: 7 }, () => (r() < 0.15 ? null : { from: n(16, 34) * 30, to: n(35, 44) * 30 })) }));
    const leagues = Array.from({ length: n(1, 8) }, (_, i) => league(`l${i}`, one(["a", "b", "c"]), n(10, 900)));
    const wants = Array.from({ length: n(1, 16) }, (_, i) => want(`w${i}`, one(leagues).id, { kind: r() < 0.3 ? "game" : "practice", sport: one(sports), size: n(1, 3) as 1 | 2 | 3, minutes: n(3, 8) * 15, teams: n(1, 9), each: n(1, 3), days: [0, 1, 2, 3, 4, 5, 6].filter(() => r() < 0.6), from: n(16, 34) * 30, to: n(34, 44) * 30, fields: r() < 0.4 ? [one(fields).id] : [], last: r() < 0.3 ? [{ field: one(fields).id, day: n(0, 6), from: n(32, 38) * 30 }] : [] }));
    const t = town({ fields, leagues, wants, policy: policy({ by: one(["players", "residents", "equal"]), cap: r() < 0.4 ? 0.5 : null, inSeason: r() < 0.3 ? [one(sports)] : null, tiers: r() < 0.3 ? { at: 400, part: 0.5 } : null, keep: r() < 0.5, gamesFirst: r() < 0.5 }) });
    const p = makePlan(t), faults = check(t, p.slots, new Map(p.shares.map((s) => [s.league, s.limit]))); assert.deepEqual(faults, [], `seed ${seed}`); assert.deepEqual(makePlan(t), p);
    for (const w of wants) { const got = p.slots.filter((s) => s.want === w.id), miss = p.misses.find((m) => m.want === w.id)?.missing ?? 0; assert.equal(got.length + miss, count(w)); assert.ok(got.every((s) => w.days.includes(s.day) && s.from >= w.from && s.to <= w.to)); }
  }
});
test("the checker sees a clash, the dark and a small field", () => {
  const t = town({ fields: [field("1", { lights: false, size: 1 })], wants: [want("1", "x"), want("2", "x", { size: 1 })] }), s = { field: "1", day: 1, league: "x", part: 0, parts: 1 };
  assert.deepEqual(check(t, [{ ...s, id: "a", want: "1", from: 960, to: 1020 }, { ...s, id: "b", want: "2", from: 1000, to: 1200 }]).map((f) => f.kind).sort(), ["clash", "dark", "size"]);
});
test("everybody meets everybody once in a full round", () => { for (const n of [2, 5, 8]) { const ids = Array.from({ length: n }, (_, i) => `t${i}`), full = rounds(ids, n % 2 ? n : n - 1).flat().map((g) => [...g].sort().join()); assert.equal(full.length, (n * (n - 1)) / 2); assert.equal(new Set(full).size, full.length); } });
test("200 made-up seasons of games: no team twice a day, no coach in two places, a fair number of games", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const r = seeded(seed), n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)), teams: Team[] = []; for (let d = 0; d < n(1, 3); d++) for (let i = 0; i < n(4, 9); i++) teams.push({ id: `${d}${i}`, name: `Team ${d}${i}`, division: `D${d}`, coach: r() < 0.3 ? `Coach ${n(1, 4)}` : "" });
    const f = [field("1", { closed: [{ from: "2027-04-03", to: "2027-04-04", why: "Easter" }] }), field("2")], places = spots(f.flatMap((x) => [540, 630, 720, 810].map((from) => ({ id: `${x.id}${from}`, field: x.id, day: 6, from, to: from + 75 }))), f, season);
    const each = n(3, 7), got = drawGames(teams, places, each); assert.deepEqual(checkGames(teams, places, got.games), [], `seed ${seed}`); assert.ok(places.every((s) => s.field !== "1" || s.date !== "2027-04-03"));
    for (const x of fairness(teams, places, got.games)) assert.ok(x.games <= each && Math.abs(2 * x.home - x.games) <= 3, `seed ${seed}`); if (places.length > got.games.length * 1.3) assert.ok(got.open.length <= 2, `seed ${seed}: ${got.open.length} open of ${got.games.length}`);
  }
});
test("after rain only the lost games move", () => {
  const teams: Team[] = Array.from({ length: 6 }, (_, i) => ({ id: `t${i}`, name: `T${i}`, division: "U10", coach: "" })), f = [field("1")], weekly = [540, 630, 720, 810].map((from) => ({ id: `p${from}`, field: "1", day: 6, from, to: from + 75 }));
  const before = drawGames(teams, spots(weekly, f, season), 5), lost = before.games.find((g) => g.spot)!.spot!.slice(-10), dry = spots(weekly, [field("1", { closed: [{ from: lost, to: lost, why: "Rain" }] })], season), after = drawGames(teams, dry, 5, before.games);
  assert.equal(after.open.length, 0); for (const g of before.games) { const n = after.games.find((x) => x.id === g.id)!; if (g.spot!.endsWith(lost)) assert.notEqual(n.spot, g.spot); else assert.equal(n.spot, g.spot); }
});
test("rain: every lost date is found, and an offer is really free", () => {
  const f = [field("1"), field("2", { parts: 2 })], w = [want("1", "x", { teams: 6 }), want("2", "x", { teams: 8 })], t = town({ fields: f, wants: w }), p = makePlan(t), date = "2027-03-10";
  const shut = [{ id: "r", fields: ["1"], from: date, to: date, why: "Rain" }], before = days(p.slots, f, season), after = days(p.slots, f, season, shut), lost = after.filter((d) => d.off);
  assert.equal(lost.length, before.filter((d) => d.field === "1" && d.date === date).length); assert.ok(lost.length > 0); const moves = [];
  for (const d of lost) {
    const now = days(p.slots, f, season, shut, moves), x = freeFor(d, w.find((v) => v.id === d.want)!, now, f, season, shut, "2027-03-10")[0]; assert.ok(x && x.date >= "2027-03-10" && !(x.field === "1" && x.date === date)); moves.push({ slot: d.slot, date, to: x });
  }
  const now = days(p.slots, f, season, shut, moves); assert.equal(now.filter((d) => d.off).length, 0); assert.equal(now.length, before.length);
  now.forEach((a, i) => { for (const b of now.slice(i + 1)) assert.ok(!(a.date === b.date && a.field === b.field && a.from < b.to && b.from < a.to && a.part < b.part + b.parts && b.part < a.part + a.parts), `${a.id} ${b.id}`); });
  assert.equal(plus("2027-02-28", 1), "2027-03-01");
});
test("referees: nobody in two places, nobody on their own team's game, and an even share", () => {
  const teams: Team[] = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, name: `T${i}`, division: "U12", coach: i === 0 ? "Ana Ruiz" : "" })), f = [field("1"), field("2")], places = spots(f.flatMap((x) => [540, 630, 720].map((from) => ({ id: `${x.id}${from}`, field: x.id, day: 6, from, to: from + 75 }))), f, season), { games } = drawGames(teams, places, 6);
  const refs = ["Ana Ruiz", "Bo Lee", "Cy Dahl", "Di Fox", "Eve Ng"].map((name, i) => ({ id: `r${i}`, name })), { by, short } = giveRefs(teams, places, games, refs, 2), at = new Map(places.map((s) => [s.id, s])); assert.equal(short.length, 0);
  for (const g of games) { if (g.home === "t0" || g.away === "t0") assert.ok(!by[g.id].includes("r0")); for (const h of games) if (g.id < h.id) { const a = at.get(g.spot!)!, b = at.get(h.spot!)!; if (a.date === b.date && a.from < b.to && b.from < a.to) assert.ok(!by[g.id].some((r) => by[h.id].includes(r))); } }
  const n = refs.map((r) => games.filter((g) => by[g.id].includes(r.id)).length); assert.ok(Math.max(...n) - Math.min(...n) <= 3, n.join());
  assert.ok(giveRefs(teams, places, games, refs.slice(0, 1), 2).short.length > 0);
});
