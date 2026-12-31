// Turns a league's weekly game places into a season of games.
import { isClosed } from "./places.ts";
import type { Field } from "./types.ts";

export type Team = { id: string; name: string; division: string; /** Two teams with the same coach never play at the same time. */ coach: string };
export type Spot = { id: string; field: string; date: string; from: number; to: number };
export type Game = { id: string; division: string; home: string; away: string; spot: string | null };
export type Draw = { games: Game[]; /** Games without a place. */ open: string[] };
const DAY = 86400000;

/** Weekly places as single dates, without the days on which the field is closed. */
export function spots(places: { id: string; field: string; day: number; from: number; to: number }[], fields: Field[], season: { from: string; to: string }): Spot[] {
  const by = new Map(fields.map((f) => [f.id, f])), out: Spot[] = [];
  for (let t = Date.parse(season.from); t <= Date.parse(season.to); t += DAY) { const d = new Date(t), date = d.toISOString().slice(0, 10); for (const p of places) { const f = by.get(p.field); if (f && p.day === d.getUTCDay() && !isClosed(f, date)) out.push({ id: `${p.id}_${date}`, field: p.field, date, from: p.from, to: p.to }); } }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.from - b.from || a.field.localeCompare(b.field));
}
/** Rounds in which everybody meets everybody: the circle method. With an odd number one team rests each round. */
export function rounds(teams: string[], many: number): [string, string][][] {
  const list: (string | null)[] = teams.length % 2 ? [...teams, null] : [...teams], n = list.length, out: [string, string][][] = []; if (teams.length < 2) return [];
  const at = new Map(teams.map((t) => [t, 0]));
  for (let r = 0; r < many; r++) {
    const k = r % (n - 1), ring = [list[0], ...list.slice(1).map((_, i) => list[1 + ((i + k) % (n - 1))])], round: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) { const a = ring[i], b = ring[n - 1 - i]; if (!a || !b) continue; const home = at.get(a)! < at.get(b)! || (at.get(a) === at.get(b) && (r + i) % 2 === 0); round.push(home ? [a, b] : [b, a]); at.set(home ? a : b, at.get(home ? a : b)! + 1); }
    out.push(round);
  }
  return out;
}
const gap = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;

/** `each` is the number of games for each team. The same input always gives the same season. */
export function drawGames(teams: Team[], places: Spot[], each: number, kept: Game[] = []): Draw {
  const team = new Map(teams.map((t) => [t.id, t])), spot = new Map(places.map((s) => [s.id, s])), divisions = [...new Set(teams.map((t) => t.division))], games: Game[] = kept.map((g) => ({ ...g })), order: { g: Game; round: number }[] = [];
  for (const d of divisions) {
    const ids = teams.filter((t) => t.division === d).map((t) => t.id); if (ids.length < 2 || kept.some((g) => g.division === d)) continue;
    const need = new Map(ids.map((i) => [i, each])); let r = 0;
    for (const round of rounds(ids, each * 2 + ids.length)) { r++; round.forEach(([home, away], i) => { if (need.get(home)! > 0 && need.get(away)! > 0) { need.set(home, need.get(home)! - 1); need.set(away, need.get(away)! - 1); const g = { id: `${d}-${r}-${i + 1}`, division: d, home, away, spot: null }; games.push(g); order.push({ g, round: r }); } }); }
  }
  for (const g of kept) if (!g.spot || !spot.has(g.spot)) { const own = games.find((x) => x.id === g.id)!; own.spot = null; order.unshift({ g: own, round: 0 }); }
  order.sort((a, b) => a.round - b.round);
  const taken = new Map<string, Game>(), of = new Map<string, Game[]>(teams.map((t) => [t.id, []]));
  const late = new Map(places.map((s) => { const same = places.filter((x) => x.date === s.date).map((x) => x.from); const lo = Math.min(...same), hi = Math.max(...same); return [s.id, hi === lo ? 0.5 : (s.from - lo) / (hi - lo)] as const; }));
  const place = (g: Game, s: string) => { g.spot = s; taken.set(s, g); of.get(g.home)!.push(g); of.get(g.away)!.push(g); };
  const lift = (g: Game) => { taken.delete(g.spot!); g.spot = null; for (const t of [g.home, g.away]) { const l = of.get(t)!; l.splice(l.indexOf(g), 1); } };
  for (const g of games) if (g.spot) place(g, g.spot);
  const coaches = new Map<string, string[]>(); for (const t of teams) if (t.coach.trim()) { const k = t.coach.trim().toLowerCase(); coaches.set(k, [...(coaches.get(k) ?? []), t.id]); }
  const mates = (id: string) => { const c = team.get(id)!.coach.trim().toLowerCase(); return c ? coaches.get(c)!.filter((x) => x !== id) : []; };
  /** Endless when it can't be: a team twice a day, or a coach in two places. Otherwise the smaller the better. */
  const cost = (g: Game, s: Spot): number => {
    let c = gap(s.date, places[0].date) * 0.6;
    for (const t of [g.home, g.away]) {
      let sum = 0, n = 0; for (const o of of.get(t)!) { if (o === g) continue; const x = spot.get(o.spot!)!, days = gap(x.date, s.date); if (days === 0) return Infinity; if (days < 3) c += 6 / days; sum += late.get(x.id)! - 0.5; n++; }
      c += n ? 2 * Math.abs(sum + late.get(s.id)! - 0.5) : 0;
      for (const m of mates(t)) for (const o of of.get(m)!) { const x = spot.get(o.spot!)!; if (o !== g && x.date === s.date) { if (x.from < s.to && s.from < x.to) return Infinity; c -= 0.5; } }
    }
    return c;
  };
  const find = (g: Game) => { let best: Spot | null = null, b = Infinity; for (const s of places) if (!taken.has(s.id)) { const c = cost(g, s); if (c < b) { b = c; best = s; } } return best; };
  const open: Game[] = [];
  for (const { g } of order) { const s = find(g); if (s) place(g, s.id); else open.push(g); }
  // Trade places while that makes the season fairer or finds room for a game without a place.
  for (let pass = 0; pass < 3; pass++) {
    for (const g of [...open]) for (const s of places) {
      const o = taken.get(s.id); if (!o || kept.some((k) => k.id === o.id && k.spot)) continue; const was = o.spot!; lift(o);
      if (cost(g, s) < Infinity) { place(g, s.id); const n = find(o); if (n) { place(o, n.id); open.splice(open.indexOf(g), 1); break; } lift(g); }
      place(o, was);
    }
    let better = 0; const free = games.filter((g) => g.spot && !kept.some((k) => k.id === g.id && k.spot));
    if (free.length < 400) for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j], sa = spot.get(a.spot!)!, sb = spot.get(b.spot!)!; if (gap(sa.date, sb.date) > 7) continue;
      const before = cost(a, sa) + cost(b, sb); lift(a); lift(b); const ca = cost(a, sb); let after = Infinity; if (ca < Infinity) { place(a, sb.id); after = ca + cost(b, sa); lift(a); }
      if (after < before - 0.01) { place(a, sb.id); place(b, sa.id); better++; } else { place(a, sa.id); place(b, sb.id); }
    }
    if (!better && !open.length) break;
  }
  games.sort((a, b) => (a.spot ?? "~").localeCompare(b.spot ?? "~")); const when = (g: Game) => (g.spot ? `${spot.get(g.spot)!.date} ${String(spot.get(g.spot)!.from).padStart(4, "0")}` : "~"); games.sort((a, b) => when(a).localeCompare(when(b)) || a.id.localeCompare(b.id));
  return { games, open: open.map((g) => g.id) };
}
/** Finds clashes in a season of games, however it was made. */
export function checkGames(teams: Team[], places: Spot[], games: Game[]): { game: string; other: string; kind: "place" | "team" | "coach" }[] {
  const spot = new Map(places.map((s) => [s.id, s])), coach = new Map(teams.map((t) => [t.id, t.coach.trim().toLowerCase()])), out: { game: string; other: string; kind: "place" | "team" | "coach" }[] = [], on = games.filter((g) => g.spot && spot.has(g.spot));
  on.forEach((a, i) => { for (const b of on.slice(i + 1)) {
    const x = spot.get(a.spot!)!, y = spot.get(b.spot!)!; if (x.date !== y.date) continue; const over = x.from < y.to && y.from < x.to, A = [a.home, a.away], B = [b.home, b.away];
    if (over && x.field === y.field && x.id === y.id) out.push({ game: a.id, other: b.id, kind: "place" });
    if (A.some((t) => B.includes(t))) out.push({ game: a.id, other: b.id, kind: "team" });
    else if (over && A.some((t) => coach.get(t) && B.some((u) => coach.get(u) === coach.get(t)))) out.push({ game: a.id, other: b.id, kind: "coach" });
  } });
  return out;
}
/** How each team fares: games, home games, and how many at the first and the last hour of the day. */
export function fairness(teams: Team[], places: Spot[], games: Game[]) {
  const spot = new Map(places.map((s) => [s.id, s])), first = new Map<string, number>(), last = new Map<string, number>(); for (const s of places) { first.set(s.date, Math.min(first.get(s.date) ?? 1e9, s.from)); last.set(s.date, Math.max(last.get(s.date) ?? 0, s.from)); }
  return teams.map((t) => { const own = games.filter((g) => g.spot && spot.has(g.spot) && (g.home === t.id || g.away === t.id)); const at = own.map((g) => spot.get(g.spot!)!); return { team: t.id, games: own.length, home: own.filter((g) => g.home === t.id).length, early: at.filter((s) => s.from === first.get(s.date)).length, late: at.filter((s) => s.from === last.get(s.date) && last.get(s.date) !== first.get(s.date)).length }; });
}

export type Ref = { id: string; name: string };
/** Gives each game its referees: the ones already at that field, then the ones with the fewest games, nobody in two places at once, and nobody on a game of a team they coach. */
export function giveRefs(teams: Team[], places: Spot[], games: Game[], refs: Ref[], need: number): { by: Record<string, string[]>; short: string[] } {
  const spot = new Map(places.map((s) => [s.id, s])), coach = new Map(teams.map((t) => [t.id, t.coach.trim().toLowerCase()])), load = new Map(refs.map((r) => [r.id, 0])), at = new Map<string, Spot[]>(refs.map((r) => [r.id, []])), by: Record<string, string[]> = {}, short: string[] = [];
  const list = games.filter((g) => g.spot && spot.has(g.spot)).sort((a, b) => { const x = spot.get(a.spot!)!, y = spot.get(b.spot!)!; return x.date.localeCompare(y.date) || x.from - y.from || a.id.localeCompare(b.id); });
  for (const g of list) {
    const s = spot.get(g.spot!)!, day = (r: Ref) => at.get(r.id)!.filter((x) => x.date === s.date);
    const free = refs.filter((r) => { const n = r.name.trim().toLowerCase(); return n !== coach.get(g.home) && n !== coach.get(g.away) && !day(r).some((x) => x.from < s.to && s.from < x.to || (x.field !== s.field && x.from < s.to + 30 && s.from < x.to + 30)); })
      .sort((a, b) => Number(day(b).some((x) => x.field === s.field)) - Number(day(a).some((x) => x.field === s.field)) || load.get(a.id)! - load.get(b.id)! || a.id.localeCompare(b.id)).slice(0, need);
    by[g.id] = free.map((r) => r.id); if (free.length < need) short.push(g.id); for (const r of free) { load.set(r.id, load.get(r.id)! + 1); at.get(r.id)!.push(s); }
  }
  return { by, short };
}
