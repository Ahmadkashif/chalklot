import { type Field, type Season, type Slot, type Span, STEP, type Want } from "./types.ts";

const DAY = 86400000;
/** Every date of a season on one day of the week. */
export function dates(s: Season, day: number): string[] {
  const out: string[] = []; for (let t = Date.parse(s.from); t <= Date.parse(s.to); t += DAY) { const d = new Date(t); if (d.getUTCDay() === day) out.push(d.toISOString().slice(0, 10)); } return out;
}
export const isClosed = (f: Field, date: string) => f.closed.find((c) => c.from <= date && date <= c.to) ?? null;
/** When the field can be used on this day of the week: open, light enough, and not closed all season. */
export function open(f: Field, s: Season, day: number): Span | null {
  const h = f.hours[day]; if (!h) return null;
  const to = f.lights ? h.to : Math.min(h.to, s.dark); if (to <= h.from) return null;
  const all = dates(s, day); return all.length && all.every((d) => isClosed(f, d)) ? null : { from: h.from, to };
}
export function usable(f: Field, s: Season): number {
  let m = 0; for (let d = 0; d < 7; d++) { const o = open(f, s, d); if (o) m += o.to - o.from; }
  return f.most === null ? m / 60 : Math.min(m / 60, f.most);
}
export const takes = (f: Field, w: Pick<Want, "sport" | "size">) => f.sports.includes(w.sport) && f.size >= w.size;
export const wide = (f: Field, w: Pick<Want, "kind">) => (w.kind === "game" ? f.parts : 1);

/** Who is where. Answers whether a place is free and in which part of the field. */
export class Board {
  private at = new Map<string, Slot[]>(); private used = new Map<string, number>(); readonly slots = new Map<string, Slot>(); private size: Map<string, number>;
  constructor(fields: Field[]) { this.size = new Map(fields.map((f) => [f.id, f.parts])); }
  /** Half a field for an hour is half an hour of the field. */
  private worth(s: Slot) { return ((s.to - s.from) / 60) * (s.parts / (this.size.get(s.field) ?? 1)); }
  private list(field: string, day: number) { const k = `${field} ${day}`; let v = this.at.get(k); if (!v) this.at.set(k, (v = [])); return v; }
  add(s: Slot) { this.list(s.field, s.day).push(s); this.used.set(s.field, (this.used.get(s.field) ?? 0) + this.worth(s)); this.slots.set(s.id, s); }
  remove(s: Slot) { const l = this.list(s.field, s.day); l.splice(l.indexOf(s), 1); this.used.set(s.field, this.used.get(s.field)! - this.worth(s)); this.slots.delete(s.id); }
  on(field: string, day: number): readonly Slot[] { return this.list(field, day); }
  hoursOn(field: string) { return this.used.get(field) ?? 0; }
  during(field: string, day: number, from: number, to: number) { return this.list(field, day).filter((x) => x.from < to && from < x.to); }
  /** The first part of the field where `parts` parts side by side are free, or -1. */
  part(f: Field, day: number, from: number, to: number, parts: number): number {
    const busy = this.during(f.id, day, from, to); if (!busy.length) return 0;
    for (let p = 0; p + parts <= f.parts; p++) if (!busy.some((b) => b.part < p + parts && p < b.part + b.parts)) return p;
    return -1;
  }
}
/** Start times worth trying: every half hour, and right before or after somebody else. */
export function starts(o: Span, w: Pick<Want, "from" | "to" | "minutes">, near: readonly Slot[]): number[] {
  const a = Math.ceil(Math.max(o.from, w.from) / STEP) * STEP, b = Math.min(o.to, w.to) - w.minutes; if (b < a) return [];
  const out = [a]; for (let t = Math.floor(a / 30) * 30 + 30; t < b; t += 30) out.push(t); if (b > a) out.push(b);
  const also = (t: number) => { if (t <= a || t >= b) return; let i = out.length; while (out[i - 1] > t) i--; if (out[i - 1] !== t) out.splice(i, 0, t); };
  for (const s of near) { also(s.to); also(s.from - w.minutes); }
  return out;
}
