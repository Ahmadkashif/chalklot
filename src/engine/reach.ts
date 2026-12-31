// Which shares are possible at all. A free Sunday is no use to a league that asked for weekday evenings.
import { open, takes } from "./places.ts";
import { type Field, type Town, type Want } from "./types.ts";

/** The longest time, up to `room` minutes, that these lengths can fill without a gap. */
function fill(room: number, lengths: number[]): number {
  const n = Math.floor(room / 5), ok = new Uint8Array(n + 1); ok[0] = 1; let best = 0;
  for (let i = 1; i <= n; i++) for (const m of lengths) { const k = Math.round(m / 5); if (i >= k && ok[i - k]) { ok[i] = 1; best = i; break; } }
  return best * 5;
}
/** Water through pipes: how much can run from node 0 to node 1. */
class Flow {
  private to: number[] = []; private cap: number[] = []; private out: number[][] = [];
  pipe(a: number, b: number, c: number) { for (const x of [a, b]) while (this.out.length <= x) this.out.push([]); this.out[a].push(this.to.length); this.to.push(b); this.cap.push(c); this.out[b].push(this.to.length); this.to.push(a); this.cap.push(0); return this.to.length - 2; }
  run(set: [number, number][], base: number[]): number {
    const cap = Float64Array.from(base); for (const [e, c] of set) cap[e] = c; let sum = 0; const n = this.out.length, level = new Int32Array(n), at = new Int32Array(n);
    const push = (x: number, most: number): number => { if (x === 1) return most; let used = 0; for (; at[x] < this.out[x].length; at[x]++) { const e = this.out[x][at[x]], y = this.to[e]; if (cap[e] < 1e-9 || level[y] !== level[x] + 1) continue; const g = push(y, Math.min(most - used, cap[e])); if (g > 0) { cap[e] -= g; cap[e ^ 1] += g; used += g; if (most - used < 1e-9) return used; } } return used; };
    for (;;) { level.fill(-1); level[0] = 0; const line = [0]; for (const x of line) for (const e of this.out[x]) if (cap[e] > 1e-9 && level[this.to[e]] < 0) { level[this.to[e]] = level[x] + 1; line.push(this.to[e]); } if (level[1] < 0) return sum; at.fill(0); sum += push(0, Infinity); }
  }
  caps() { return [...this.cap]; }
}
/** Says how many of these hours can be given at the same time, looking at days, hours, sizes, lights and rest. It counts hours only, so the plan itself can still come out a little lower. */
export function reach(t: Town, fields: Field[], wants: Want[], claimOf: (w: Want) => string, weigh: (w: Want) => number): (hours: Map<string, number>) => number {
  const flow = new Flow(); let next = 2; const claims = new Map<string, number>(), taps = new Map<string, number>(), nodes = wants.map((w) => { const c = claimOf(w); if (!claims.has(c)) { claims.set(c, next++); taps.set(c, flow.pipe(0, claims.get(c)!, 0)); } const n = next++; flow.pipe(claims.get(c)!, n, weigh(w)); return n; });
  // Field days that the same requests can use are one large pool.
  const pools = new Map<string, { cap: number; to: number; in: Map<number, number> }>();
  for (const f of fields) {
    let end = 1; if (f.most !== null) { end = next++; flow.pipe(end, 1, f.most * f.parts); }
    for (let d = 0; d < 7; d++) {
      const o = open(f, t.season, d); if (!o) continue; const own: [number, number][] = [], lengths = new Set<number>(); let from = 1440, to = 0;
      wants.forEach((w, i) => { if (!takes(f, w) || !w.days.includes(d)) return; const a = Math.max(o.from, w.from), b = Math.min(o.to, w.to); if (b - a < w.minutes) return; const wide = w.kind === "game" ? f.parts : 1; own.push([i, Math.min(Math.floor((b - a) / w.minutes) * w.minutes * f.parts, (w.kind === "game" ? Math.max(1, Math.floor(w.teams / 2)) : w.teams) * w.minutes * wide) / 60]); lengths.add(w.minutes); from = Math.min(from, a); to = Math.max(to, b); });
      if (!own.length) continue; const k = `${end} ${own.map(([i]) => i).join()}`, cap = (fill(to - from, [...lengths]) * f.parts) / 60; let p = pools.get(k); if (!p) pools.set(k, (p = { cap: 0, to: end, in: new Map() })); p.cap += cap; for (const [i, c] of own) p.in.set(i, (p.in.get(i) ?? 0) + c);
    }
  }
  for (const p of pools.values()) { const n = next++; flow.pipe(n, p.to, p.cap); for (const [i, c] of p.in) flow.pipe(nodes[i], n, c); }
  const base = flow.caps(); return (hours) => flow.run([...hours].filter(([c]) => taps.has(c)).map(([c, h]) => [taps.get(c)!, h]), base);
}
