import { claimOf, hours, type League, type Policy, type Share, type Town, type Want } from "./types.ts";
import { usable } from "./places.ts";
import { reach } from "./reach.ts";

type Claim = { id: string; /** The league, when one league has two claims. */ owner?: string; group: string; weight: number; players: number; asked: number };
/** Shares hours in proportion to the weights. What one doesn't need goes to the others. */
export function pour(total: number, claims: { id: string; weight: number; most: number }[]): Map<string, number> {
  const out = new Map(claims.map((c) => [c.id, 0])); let open = claims.filter((c) => c.most > 0 && c.weight > 0), left = total;
  while (open.length && left > 1e-9) {
    const all = open.reduce((s, c) => s + c.weight, 0), full = open.filter((c) => (left * c.weight) / all >= c.most - 1e-9);
    if (!full.length) { for (const c of open) out.set(c.id, (left * c.weight) / all); return out; }
    for (const c of full) { out.set(c.id, c.most); left -= c.most; }
    open = open.filter((c) => !full.includes(c));
  }
  return out;
}
/** The same, when the calendar has a say: everybody rises together in proportion to the weights, and whoever has no more days or fields to use stops there. */
function rise(total: number, claims: { id: string; weight: number; most: number }[], can: (more: Map<string, number>) => boolean): Map<string, number> {
  const out = new Map(claims.map((c) => [c.id, 0])); let open = claims.filter((c) => c.most > 1e-6 && c.weight > 0), left = total;
  while (open.length && left > 0.01) {
    const at = (x: number) => { const m = new Map(out); for (const c of open) m.set(c.id, Math.min(c.most, out.get(c.id)! + x * c.weight)); return m; }, sum = (m: Map<string, number>) => [...m.values()].reduce((s, h) => s + h, 0), ok = (m: Map<string, number>) => sum(m) <= total + 1e-6 && can(m);
    let lo = 0, hi = Math.max(...open.map((c) => (c.most - out.get(c.id)!) / c.weight)); if (ok(at(hi))) lo = hi; else for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (ok(at(mid))) lo = mid; else hi = mid; }
    for (const [id, h] of at(lo)) out.set(id, h); left = total - sum(out);
    const more = open.filter((c) => { const h = out.get(c.id)!; if (h >= c.most - 0.01) return false; return ok(new Map(out).set(c.id, h + 0.01)); }); if (more.length === open.length) break; open = more;
  }
  return out;
}
const LATE = "~";
/** The policy's answer in hours, before anybody looks at the calendar: group after group, large and small leagues apart, nobody above the limit. */
export function byPolicy(total: number, policy: Policy, claims: Claim[], limit = policy.cap === null ? total : total * policy.cap, can?: (hours: Map<string, number>) => boolean): Map<string, number> {
  const out = new Map(claims.map((c) => [c.id, 0])); let left = total;
  const has = (c: Claim) => claims.reduce((s, x) => s + ((x.owner ?? x.id) === (c.owner ?? c.id) ? out.get(x.id)! : 0), 0);
  const give = (hours: number, list: Claim[]) => { let used = 0; const want = list.map((c) => ({ id: c.id, weight: c.weight, most: Math.max(0, Math.min(c.asked - out.get(c.id)!, limit - has(c))) })); for (const [id, h] of can ? rise(hours, want, (more) => { const all = new Map(out); for (const [id, h] of more) all.set(id, all.get(id)! + h); return can(all); }) : pour(hours, want)) { out.set(id, out.get(id)! + h); used += h; } return used; };
  for (const g of [...policy.groups.map((x) => x.id), null, LATE]) {
    const list = claims.filter((c) => (g === null ? c.group !== LATE && !policy.groups.some((x) => x.id === c.group) : c.group === g));
    if (!list.length || left <= 0) continue;
    if (policy.tiers) {
      const big = list.filter((c) => c.players >= policy.tiers!.at), small = list.filter((c) => c.players < policy.tiers!.at), first = left;
      left -= give(first * policy.tiers.part, big); left -= give(first * (1 - policy.tiers.part), small);
    }
    left -= give(left, list);
  }
  return out;
}
export const weightOf = (l: League, p: Policy) => (p.by === "equal" ? 1 : Math.max(1, p.by === "residents" ? l.residents : l.players));

/** Fields and sports that have nothing to do with each other are shared out apart: a ball diamond is no use to a soccer club. */
export function pools(t: Town): { fields: Set<string>; wants: Want[]; hours: number }[] {
  const root = new Map<string, string>(), find = (x: string): string => { const p = root.get(x) ?? x; if (p === x) return x; const r = find(p); root.set(x, r); return r; };
  for (const w of t.wants) for (const f of t.fields) if (f.sports.includes(w.sport) && f.size >= w.size) root.set(find(`f${f.id}`), find(`w${w.id}`));
  const by = new Map<string, { fields: Set<string>; wants: Want[]; hours: number }>(), at = (k: string) => { const r = find(k); if (!by.has(r)) by.set(r, { fields: new Set(), wants: [], hours: 0 }); return by.get(r)!; };
  for (const w of t.wants) at(`w${w.id}`).wants.push(w);
  for (const f of t.fields) { const p = at(`f${f.id}`); p.fields.add(f.id); p.hours += usable(f, t.season) * f.parts; }
  return [...by.values()].filter((p) => p.wants.length);
}
/** Hours count for each part of a field, so half a field for an hour is half as much as a whole one. */
export const weightHours = (w: Want, parts: number) => (hours(w) * (w.kind === "game" ? parts : 1));

/** One line for each claim: a league, and a league's requests out of season under its id with "~". */
export function shares(t: Town): Map<string, Omit<Share, "given">> {
  const out = new Map<string, Omit<Share, "given">>(t.leagues.flatMap((l) => [l.id, `${l.id}~`].map((id) => [id, { league: l.id, asked: 0, share: 0, limit: 0 }] as const))), size = new Map(t.fields.map((f) => [f.id, f.parts]));
  for (const p of pools(t)) {
    const parts = p.fields.size ? [...p.fields].reduce((s, id) => s + size.get(id)!, 0) / p.fields.size : 1, asked = new Map<string, number>();
    for (const w of p.wants) { const c = claimOf(w, t.policy); asked.set(c, (asked.get(c) ?? 0) + weightHours(w, parts)); }
    const claims = t.leagues.flatMap((l) => [l.id, `${l.id}~`].filter((id) => asked.has(id)).map((id) => ({ id, owner: l.id, group: id === l.id ? l.group : LATE, weight: weightOf(l, t.policy), players: l.players, asked: asked.get(id)! })));
    // The limit is a part of all hours. The shares are made only of hours that somebody asked for and could use.
    const flow = reach(t, t.fields.filter((f) => p.fields.has(f.id)), p.wants, (w) => claimOf(w, t.policy), (w) => weightHours(w, parts)), can = (h: Map<string, number>) => { let sum = 0; for (const x of h.values()) sum += x; return flow(h) >= sum - 1e-4; };
    const got = byPolicy(flow(asked), t.policy, claims, t.policy.cap === null ? p.hours : p.hours * t.policy.cap, can);
    for (const c of claims) { const s = out.get(c.id)!; s.asked += c.asked; s.share += got.get(c.id)!; s.limit += t.policy.cap === null ? p.hours : p.hours * t.policy.cap; }
  }
  return out;
}
