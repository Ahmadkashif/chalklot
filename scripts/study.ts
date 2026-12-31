// How the planner does on a real season, next to first come, first served.
//   node scripts/study.ts permits.csv
// The file is made from the permits that Washington, DC published for fall 2023 (see README). It stays out of the product.
import { readFileSync, writeFileSync } from "node:fs";
import { check } from "../src/engine/check.ts";
import { makePlan } from "../src/engine/plan.ts";
import { Board, open, starts, takes, wide } from "../src/engine/places.ts";
import { shares } from "../src/engine/shares.ts";
import { count, type Field, type League, type Slot, type Town, type Want } from "../src/engine/types.ts";

const split = (l: string) => { const out: string[] = []; let c = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(c); c = ""; } else c += ch; } out.push(c); return out; };
type Row = { who: string; what: string; where: string; date: string; heads: number; from: number; to: number; day: number };
const rows: Row[] = readFileSync(process.argv[2], "utf8").trim().split(/\r?\n/).map(split).map(([who, what, where, date, , heads, from, to]) => ({ who: who.toLowerCase(), what, where, date, heads: Number(heads), from: Number(from), to: Number(to), day: new Date(date).getUTCDay() }));

// Permits that overlap on the same field and date, between two different groups.
let twice = 0; const by = new Map<string, Row[]>(); for (const r of rows) { const k = `${r.where} ${r.date}`; by.set(k, [...(by.get(k) ?? []), r]); }
for (const v of by.values()) v.forEach((a, i) => { for (const b of v.slice(i + 1)) if (a.who !== b.who && a.from < b.to && b.from < a.to) twice++; });

// A place used on six or more dates of the eleven weeks counts as a weekly place, and as what the group asked for.
const weekly = new Map<string, Row & { n: number }>(); for (const r of rows) { const k = [r.who, r.where, r.day, r.from, r.to].join("|"), x = weekly.get(k); if (x) { x.n++; x.heads = Math.max(x.heads, r.heads); } else weekly.set(k, { ...r, n: 1 }); }
const base = [...weekly.values()].filter((x) => x.n >= 6 && x.to <= 1380 && x.from >= 420), ball = (r: Row) => /base|soft|ball league|little league|\bll\b|kickball/i.test(r.what) || /little league/.test(r.who);
const ids = new Map<string, string>(), id = (s: string, p: string) => { if (!ids.has(p + s)) ids.set(p + s, `${p}${ids.size}`); return ids.get(p + s)!; };
const names = [...new Set(base.map((r) => r.where))], sport = (r: Row) => (ball(r) ? "Baseball" : "Soccer");
const fields: Field[] = names.map((n) => { const u = base.filter((r) => r.where === n), late = u.some((r) => r.to > 1140); const h = (d: number) => { const v = u.filter((r) => (d % 6 === 0) === (r.day % 6 === 0)); return v.length ? { from: Math.min(...v.map((r) => r.from)), to: Math.max(...v.map((r) => r.to)) } : null; }; return { id: id(n, "f"), name: n, sports: [...new Set(u.map(sport))], size: 3, lights: late, hours: Array.from({ length: 7 }, (_, d) => h(d)), parts: 1, most: null, closed: [] }; });
const heads = new Map<string, number>(); for (const r of base) heads.set(r.who, Math.max(heads.get(r.who) ?? 0, r.heads));
const leagues: League[] = [...heads].map(([n, h]) => ({ id: id(n, "l"), name: n, group: "all", players: h, residents: h }));

/** Every group asks for what it had, times `more`. It takes the hour before or after too, and any field for its sport. */
function town(more: number): Town {
  const wants: Want[] = []; let k = 0;
  for (const r of base) {
    const long = r.to - r.from, pieces = long > 240 ? Math.round(long / 150) : 1, minutes = Math.round(long / pieces / 15) * 15, times = Math.max(1, Math.round(pieces * more));
    wants.push({ id: `w${k++}`, league: id(r.who, "l"), name: r.what, kind: "practice", sport: sport(r), size: 3, minutes, teams: times, each: 1, days: r.day % 6 === 0 ? [0, 6] : [1, 2, 3, 4, 5], from: Math.max(420, r.from - 60), to: Math.min(1380, r.to + 60), fields: [id(r.where, "f")], last: [] });
  }
  return { fields, leagues, wants, season: { from: "2023-09-04", to: "2023-11-19", dark: 1140 }, policy: { groups: [{ id: "all", name: "All" }], by: "players", cap: 0.5, tiers: null, inSeason: null, keep: false, gamesFirst: false } };
}
/** First come, first served: one league after another takes the first free place it likes, its own field first. */
function inOrder(t: Town, order: League[]): Slot[] {
  const b = new Board(t.fields), cache = new Map<string, ReturnType<typeof open>>(), seen = (f: Field, d: number) => { const k = `${f.id} ${d}`; if (!cache.has(k)) cache.set(k, open(f, t.season, d)); return cache.get(k)!; }; let n = 0;
  for (const l of order) for (const w of t.wants.filter((x) => x.league === l.id)) {
    const list = t.fields.filter((f) => takes(f, w)).sort((x, y) => Number(w.fields.includes(y.id)) - Number(w.fields.includes(x.id)));
    for (let i = 0; i < count(w); i++)
    find: for (const f of list) for (const day of w.days) { const o = seen(f, day); if (!o) continue; for (const from of starts(o, w, b.on(f.id, day))) { const part = b.part(f, day, from, from + w.minutes, wide(f, w)); if (part >= 0) { b.add({ id: `x${n++}`, want: w.id, league: l.id, field: f.id, day, from, to: from + w.minutes, part, parts: 1 }); break find; } } }
  }
  return [...b.slots.values()];
}
/** A draft, as some cities run it: in a drawn order each league picks one place, round after round, and stops at its share. */
function draft(t: Town, order: League[]): Slot[] {
  const b = new Board(t.fields), s = shares(t), held = new Map<string, number>(), left = new Map(t.wants.map((w) => [w.id, count(w)])); let n = 0, live = [...order];
  const cache = new Map(t.fields.map((f) => [f.id, Array.from({ length: 7 }, (_, d) => open(f, t.season, d))]));
  while (live.length) live = live.filter((l) => {
    for (const w of t.wants) {
      if (w.league !== l.id || !left.get(w.id)) continue; const g = held.get(l.id) ?? 0, top = s.get(l.id)!; if (g + w.minutes / 60 > top.share + w.minutes / 120) continue;
      const list = t.fields.filter((f) => takes(f, w)).sort((x, y) => Number(w.fields.includes(y.id)) - Number(w.fields.includes(x.id)));
      for (const f of list) for (const day of w.days) { const o = cache.get(f.id)![day]; if (!o) continue; for (const from of starts(o, w, b.on(f.id, day))) if (b.part(f, day, from, from + w.minutes, 1) >= 0) { b.add({ id: `d${n++}`, want: w.id, league: l.id, field: f.id, day, from, to: from + w.minutes, part: 0, parts: 1 }); left.set(w.id, left.get(w.id)! - 1); held.set(l.id, g + w.minutes / 60); return true; } }
      left.set(w.id, 0);
    }
    return false;
  });
  return [...b.slots.values()];
}
const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
function measure(t: Town, slots: Slot[]) {
  const s = shares(t), got = new Map<string, number>(); for (const x of slots) got.set(x.league, (got.get(x.league) ?? 0) + (x.to - x.from) / 60);
  const part = t.leagues.map((l) => Math.min(1, (got.get(l.id) ?? 0) / s.get(l.id)!.share)).sort((a, b) => a - b), low = part.slice(0, Math.ceil(part.length / 10));
  return { hours: [...got.values()].reduce((a, b) => a + b, 0), below: part.filter((x) => x < 0.75).length, none: part.filter((x) => x === 0).length, tenth: low.reduce((a, b) => a + b, 0) / low.length, worst: part[0], faults: check(t, slots).length };
}
const out: Record<string, unknown> = { rows: rows.length, twice, leagues: leagues.length, fields: fields.length, weekly: base.length };
for (const more of (process.env.MORE ?? '1,1.5,2').split(',').map(Number)) {
  const t = town(more), asked = t.wants.reduce((s, w) => s + (count(w) * w.minutes) / 60, 0), t0 = performance.now(), p = makePlan(t), ms = performance.now() - t0, ours = measure(t, p.slots);
  const tries = (how: typeof inOrder) => Array.from({ length: 20 }, (_, i) => { const r = seeded(i + 1), o = t.leagues.map((l) => [r(), l] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]); return measure(t, how(t, o)); });
  const sum = (runs: ReturnType<typeof measure>[]) => { const mean = (k: keyof (typeof runs)[0]) => Math.round((runs.reduce((s, r) => s + r[k], 0) / runs.length) * 1000) / 1000;
  return { hours: mean("hours"), below: mean("below"), none: mean("none"), tenth: mean("tenth"), worst: mean("worst"), faults: mean("faults"), bestHours: Math.max(...runs.map((r) => r.hours)), leastBelow: Math.min(...runs.map((r) => r.below)) }; };
  const row = { asked: Math.round(asked), seconds: Math.round(ms) / 1000, ours, first: sum(tries(inOrder)), draft: sum(tries(draft)) };
  out[`x${more}`] = row; console.log(more, JSON.stringify(row));
}
console.log(out.rows, "rows", out.twice, "overlaps between groups", out.leagues, "groups", out.fields, "fields", out.weekly, "weekly places");
if (process.argv[3]) writeFileSync(process.argv[3], `${JSON.stringify(out, null, 1)}\n`);
