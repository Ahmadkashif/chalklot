import { Board, open, starts, takes, usable, wide } from "./places.ts";
import { shares as split } from "./shares.ts";
import { claimOf, count, type Field, type League, type Miss, type Place, type Plan, type Slot, type Town, type Want } from "./types.ts";

const EPS = 1e-6;
/** How often one request can use one day: each team trains or plays once a day. */
export const perDay = (w: Want) => Math.max(1, w.kind === "game" ? Math.floor(w.teams / 2) : w.teams);
type Try = { field: Field; day: number; from: number; part: number; score: number };

/** The planner. The same town and the same fixed slots always give the same plan. With `look` it adds nothing: it only works out the shares and the reasons for a plan somebody made by hand. */
export function makePlan(t: Town, fixed: Slot[] = [], look = false): Plan {
  const board = new Board(t.fields), field = new Map(t.fields.map((f) => [f.id, f])), want = new Map(t.wants.map((w) => [w.id, w]));
  const opens = new Map(t.fields.map((f) => [f.id, Array.from({ length: 7 }, (_, d) => open(f, t.season, d))])), fits = new Map(t.wants.map((w) => [w.id, t.fields.filter((f) => takes(f, w))]));
  const policy = split(t), given = new Map(t.leagues.map((l) => [l.id, 0])), claimed = new Map<string, number>(), claim = new Map(t.wants.map((w) => [w.id, claimOf(w, t.policy)])), have = new Map(t.wants.map((w) => [w.id, 0])), onDay = new Map<string, number>();
  let next = 1;
  for (const s of fixed) { const n = Number(s.id.replace(/\D/g, "")); if (n >= next) next = n + 1; }
  const worth = (s: Slot) => ((s.to - s.from) / 60) * s.parts, key = (w: string, d: number) => `${w} ${d}`;
  const turn = new Map<string, number>(), touch = (s: Slot) => { const k = key(s.field, s.day); turn.set(k, (turn.get(k) ?? 0) + 1); };
  const add = (s: Slot) => { touch(s); board.add(s); given.set(s.league, (given.get(s.league) ?? 0) + worth(s)); claimed.set(claim.get(s.want)!, (claimed.get(claim.get(s.want)!) ?? 0) + worth(s)); have.set(s.want, (have.get(s.want) ?? 0) + 1); onDay.set(key(s.want, s.day), (onDay.get(key(s.want, s.day)) ?? 0) + 1); };
  const drop = (s: Slot) => { touch(s); board.remove(s); given.set(s.league, given.get(s.league)! - worth(s)); claimed.set(claim.get(s.want)!, claimed.get(claim.get(s.want)!)! - worth(s)); have.set(s.want, have.get(s.want)! - 1); onDay.set(key(s.want, s.day), onDay.get(key(s.want, s.day))! - 1); };
  const stay = new Set(fixed.map((s) => s.id));
  for (const s of fixed) if (field.has(s.field) && want.has(s.want)) add(s);

  // How many hours of requests lean on each half hour of each field. Quiet places are used first, so that they don't crowd out a request with no other choice.
  const press = new Map<string, Float64Array>();
  for (const w of t.wants) {
    const cells: [Float64Array, number][] = [];
    for (const f of fits.get(w.id)!) for (const d of w.days) { const o = opens.get(f.id)![d]; if (!o) continue; const k = key(f.id, d); let a = press.get(k); if (!a) press.set(k, (a = new Float64Array(48))); for (let c = Math.ceil(Math.max(o.from, w.from) / 30); c < Math.floor(Math.min(o.to, w.to) / 30); c++) cells.push([a, c]); }
    for (const [a, c] of cells) a[c] += (count(w) * w.minutes) / 30 / cells.length;
  }
  const pressure = (f: string, d: number, from: number, to: number) => { const a = press.get(key(f, d)); if (!a) return 0; let s = 0, n = 0; for (let c = Math.floor(from / 30); c * 30 < to; c++) { s += a[c]; n++; } return s / n; };

  const shortest = new Map(t.fields.map((f) => { const m = t.wants.filter((w) => takes(f, w)).map((w) => w.minutes); return [f.id, m.length ? Math.min(...m) : 60]; }));
  const room = (f: Field, w: Want) => f.most === null || board.hoursOn(f.id) + (w.minutes / 60) * (wide(f, w) / f.parts) <= f.most + EPS;
  const score = (w: Want, f: Field, d: number, from: number): number => {
    const to = from + w.minutes, i = w.fields.indexOf(f.id); let s = i < 0 ? 0 : 3 - Math.min(i, 4) * 0.3;
    if (t.policy.keep && w.last.some((p) => p.field === f.id && p.day === d && p.from === from)) s += 6;
    s -= Math.min(4, 1.5 * pressure(f.id, d, from, to)) + 0.7 * (f.size - w.size) + 0.15 * (f.sports.length - 1);
    if (f.lights && to <= t.season.dark) s -= 0.4;
    const o = opens.get(f.id)![d]!; let before = from - o.from, after = o.to - to;
    for (const x of board.on(f.id, d)) { if (x.want === w.id && (x.from === from || x.to === from || x.from === to)) s += 0.6; if (x.to <= from) before = Math.min(before, from - x.to); if (x.from >= to) after = Math.min(after, x.from - to); }
    for (const gap of [before, after]) if (gap > 0 && gap < shortest.get(f.id)!) s -= 1;
    return s;
  };
  function* tries(w: Want, days = w.days, win: { from: number; to: number } = w): Generator<Try> {
    for (const f of fits.get(w.id)!) {
      if (!room(f, w)) continue; const parts = wide(f, w);
      for (const d of days) {
        const o = opens.get(f.id)![d]; if (!o || (onDay.get(key(w.id, d)) ?? 0) >= perDay(w)) continue;
        const near = t.policy.keep ? [...board.on(f.id, d), ...w.last.filter((p) => p.field === f.id && p.day === d).map((p) => ({ from: p.from + w.minutes, to: p.from }) as Slot)] : board.on(f.id, d);
        for (const from of starts(o, { from: win.from, to: win.to, minutes: w.minutes }, near)) { const part = board.part(f, d, from, from + w.minutes, parts); if (part >= 0) yield { field: f, day: d, from, part, score: score(w, f, d, from) }; }
      }
    }
  }
  const best = (w: Want, not?: (x: Try) => boolean) => { let b: Try | null = null; for (const x of tries(w)) if ((!b || x.score > b.score + EPS) && !not?.(x)) b = x; return b; };
  const put = (w: Want, x: Try) => { const s: Slot = { id: `s${next++}`, want: w.id, league: w.league, field: x.field.id, day: x.day, from: x.from, to: x.from + w.minutes, part: x.part, parts: wide(x.field, w) }; add(s); return s; };

  // A request with no free place stays without one until somebody moves away, so the answer is kept until then.
  let moves = 0; const none = new Map<string, number>(), free = new Map<string, boolean>();
  const stuckNow = (w: Want) => { if (none.get(w.id) === moves) return true; const k = `${w.id} ${moves}`; let ok = free.get(k); if (ok === undefined) { ok = !tries(w).next().done; free.set(k, ok); } if (!ok) none.set(w.id, moves); return !ok; };

  const kept = (s: Slot) => stay.has(s.id) || (t.policy.keep && want.get(s.want)!.last.some((p) => p.field === s.field && p.day === s.day && p.from === s.from));
  /** Nothing is free, but two short gaps may make one place: move the times on one field and day closer together. Everybody keeps the field and the day. */
  const failed = new Map<string, number>();
  function squeeze(w: Want): boolean {
    for (const f of fits.get(w.id)!) { if (!room(f, w)) continue; const parts = wide(f, w);
      for (const d of w.days) {
        const o = opens.get(f.id)![d]; if (!o || (onDay.get(key(w.id, d)) ?? 0) >= perDay(w)) continue;
        const ask = `${f.id} ${d} ${w.minutes} ${w.from} ${w.to} ${parts}`, now = turn.get(key(f.id, d)) ?? 0; if (failed.get(ask) === now) continue; failed.set(ask, now);
        const all = [...board.on(f.id, d)], used = all.reduce((s, x) => s + (x.to - x.from) * x.parts, 0); if ((o.to - o.from) * f.parts - used < w.minutes * parts) continue;
        const free = all.filter((s) => !kept(s)); if (!free.length) continue;
        for (const s of free) board.remove(s);
        const jobs = [...free.map((s) => ({ s, w: want.get(s.want)!, parts: s.parts })), { s: null as Slot | null, w, parts }];
        for (const by of [(a: Want, b: Want) => a.to - b.to || a.from - b.from, (a: Want, b: Want) => a.from - b.from || a.to - b.to]) {
          const put1: Slot[] = [];
          for (const j of [...jobs].sort((a, b) => b.parts - a.parts || by(a.w, b.w))) {
            let done = false;
            for (const from of [...starts(o, j.w, board.on(f.id, d))]) { const part = board.part(f, d, from, from + j.w.minutes, j.parts); if (part < 0) continue; const n: Slot = { ...(j.s ?? { id: "new", want: w.id, league: w.league, field: f.id, day: d }), from, to: from + j.w.minutes, part, parts: j.parts }; board.add(n); put1.push(n); done = true; break; }
            if (!done) break;
          }
          for (const n of put1) board.remove(n);
          if (put1.length === jobs.length) { for (const n of put1) if (n.id !== "new") board.add(n); const n = put1.find((x) => x.id === "new")!; put(w, { field: f, day: d, from: n.from, part: n.part, score: 0 }); moves++; return true; }
        }
        for (const s of free) board.add(s);
      }
    }
    return false;
  }
  /** Nothing is free: look for a place whose holders can all move somewhere else that suits them. */
  function shove(w: Want): boolean {
    const spots: { f: Field; d: number; from: number; hit: Slot[] }[] = [];
    for (const f of fits.get(w.id)!) for (const d of w.days) {
      const o = opens.get(f.id)![d]; if (!o || (onDay.get(key(w.id, d)) ?? 0) >= perDay(w)) continue;
      for (const from of starts(o, w, board.on(f.id, d))) { const hit = board.during(f.id, d, from, from + w.minutes); if (hit.length <= 3 && hit.every((s) => !stay.has(s.id) && s.want !== w.id && !stuckNow(want.get(s.want)!) && !(t.policy.keep && want.get(s.want)!.last.some((p) => p.field === s.field && p.day === s.day && p.from === s.from)))) spots.push({ f, d, from, hit }); }
    }
    spots.sort((a, b) => a.hit.length - b.hit.length || a.from - b.from);
    for (const { f, d, from, hit } of spots.slice(0, 10)) {
      for (const s of hit) drop(s);
      const part = room(f, w) ? board.part(f, d, from, from + w.minutes, wide(f, w)) : -1, moved: Slot[] = [];
      const mine = part < 0 ? null : put(w, { field: f, day: d, from, part, score: 0 });
      if (mine) for (const s of hit) { const v = want.get(s.want)!, x = best(v); if (!x) break; const n = { ...s, field: x.field.id, day: x.day, from: x.from, to: x.from + v.minutes, part: x.part, parts: wide(x.field, v) }; add(n); moved.push(n); }
      if (mine && moved.length === hit.length) { moves++; return true; }
      for (const s of moved) drop(s); if (mine) drop(mine); for (const s of hit) add(s);
    }
    return false;
  }
  const rank = (l: League) => { const i = t.policy.groups.findIndex((g) => g.id === l.group); return i < 0 ? t.policy.groups.length : i; };
  const units = new Map<string, number>(), choices = new Map(t.wants.map((w) => [w.id, fits.get(w.id)!.length * w.days.length * (w.to - w.from)])), choice = (w: Want) => choices.get(w.id)!, unit = (w: Want) => units.get(w.id)!;
  for (const w of t.wants) { const f = fits.get(w.id)!; units.set(w.id, (w.minutes / 60) * (w.kind === "game" && f.length ? Math.min(...f.map((x) => x.parts)) : 1)); }
  const mine = new Map(t.leagues.map((l) => [l.id, t.wants.filter((w) => w.league === l.id && fits.get(w.id)!.length)]));

  type Claimant = { id: string; league: League; rank: number; wants: Want[] };
  const claimants: Claimant[] = t.leagues.flatMap((l) => [{ id: l.id, league: l, rank: rank(l), wants: mine.get(l.id)!.filter((w) => claim.get(w.id) === l.id) }, { id: `${l.id}~`, league: l, rank: t.policy.groups.length + 1, wants: mine.get(l.id)!.filter((w) => claim.get(w.id) !== l.id) }]).filter((c) => c.wants.length);
  const has = (c: Claimant) => claimed.get(c.id) ?? 0;
  // Last season's places first, group after group, each league up to its share.
  if (t.policy.keep && !look) for (const l of [...claimants].sort((a, b) => a.rank - b.rank)) for (const w of l.wants) for (const p of w.last) {
    if (!w.days.includes(p.day) || have.get(w.id)! >= count(w) || has(l) + unit(w) > policy.get(l.id)!.share + EPS) continue;
    const x = [...tries(w, [p.day])].find((x) => x.field.id === p.field && x.from === p.from); if (x) put(w, x);
  }
  // Then up to the share, and after that what is left, up to the limit. Always the league that is furthest behind.
  if (!look) for (const pass of ["share", "limit"] as const) {
    for (const kind of t.policy.gamesFirst ? [["game"], ["practice"]] : [["game", "practice"]]) {
      for (let r = 0; r <= t.policy.groups.length + 1; r++) {
        const stuck = new Set<string>(), list = claimants.filter((l) => l.rank === r);
        for (;;) {
          let pick: { w: Want; far: number } | null = null;
          for (const l of list) {
            const s = policy.get(l.id)!, top = pass === "share" ? s.share : Infinity, g = has(l), all = given.get(l.league.id)!, limit = policy.get(l.league.id)!.limit + policy.get(`${l.league.id}~`)!.limit, far = g / Math.max(EPS, s.share);
            if (pick && far >= pick.far) continue;
            let w: Want | null = null;
            for (const x of l.wants) if (kind.includes(x.kind) && !stuck.has(x.id) && have.get(x.id)! < count(x) && g + unit(x) <= top + (pass === "share" ? unit(x) / 2 : 0) + EPS && all + unit(x) <= limit + EPS && (!w || choice(x) < choice(w) || (choice(x) === choice(w) && have.get(x.id)! / count(x) < have.get(w.id)! / count(w)))) w = x;
            if (w) pick = { w, far };
          }
          if (!pick) break;
          const x = best(pick.w); if (x) put(pick.w, x); else if (!squeeze(pick.w) && !shove(pick.w)) stuck.add(pick.w.id);
        }
      }
    }
  }

  const slots = [...board.slots.values()].sort((a, b) => a.day - b.day || a.from - b.from || a.field.localeCompare(b.field) || a.part - b.part);
  const misses: Miss[] = [], top = (l: string) => policy.get(l)!.limit + policy.get(`${l}~`)!.limit;
  for (const w of t.wants) {
    const missing = count(w) - have.get(w.id)!; if (missing <= 0) continue;
    const list = fits.get(w.id)!, daysOpen = w.days.filter((d) => list.some((f) => { const o = opens.get(f.id)![d]; return o && Math.min(o.to, w.to) - Math.max(o.from, w.from) >= w.minutes; }));
    const why: Miss["why"] = !list.length ? "sport" : !daysOpen.length ? "hours" : given.get(w.league)! + unit(w) > top(w.league) + EPS ? "limit" : daysOpen.every((d) => (onDay.get(key(w.id, d)) ?? 0) >= perDay(w)) ? "days" : "full";
    const holders = new Set<string>(); if (why === "full") for (const f of list) for (const d of daysOpen) for (const s of board.during(f.id, d, w.from, w.to)) if (s.league !== w.league) holders.add(s.league);
    const offers: (Place & { far: number })[] = [];
    if (why !== "sport" && why !== "limit") for (const x of tries(w, [0, 1, 2, 3, 4, 5, 6], { from: Math.max(0, w.from - 180), to: Math.min(1440, w.to + 180) })) offers.push({ field: x.field.id, day: x.day, from: x.from, far: (w.days.includes(x.day) ? 0 : 120) + Math.max(0, w.from - x.from, x.from + w.minutes - w.to) - x.score });
    const seen = new Set<string>();
    misses.push({ want: w.id, missing, why, holders: [...holders], offers: offers.sort((a, b) => a.far - b.far).filter((o) => { const k = key(o.field, o.day); return !seen.has(k) && seen.add(k); }).slice(0, 3).map(({ field, day, from }) => ({ field, day, from })) });
  }
  return { slots, misses, hours: t.fields.reduce((s, f) => s + usable(f, t.season) * f.parts, 0), shares: t.leagues.map((l) => { const a = policy.get(l.id)!, b = policy.get(`${l.id}~`)!; return { league: l.id, asked: a.asked + b.asked, share: a.share + b.share, limit: a.limit + b.limit, given: given.get(l.id)! }; }) };
}
