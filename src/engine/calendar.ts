// The weekly plan on real dates: closed days, and new places for what was lost.
import { isClosed, takes, wide } from "./places.ts";
import { type Field, type Season, type Slot, STEP, type Want } from "./types.ts";

/** Fields shut for some days, for rain or repair. */
export type Shut = { id: string; fields: string[]; from: string; to: string; why: string };
/** One lost date and its new place. */
export type Move = { slot: string; date: string; to: { date: string; field: string; from: number; part: number; parts: number } };
export type Day = { /** The slot and its first date. It stays the same after a move. */ id: string; slot: string; want: string; league: string; date: string; field: string; from: number; to: number; part: number; parts: number; /** Why it can't be used. */ off: string | null; moved: boolean };
const DAY = 86400000;
export const plus = (date: string, n: number) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(date).getUTCDay();
export const offOn = (f: Field, date: string, shut: Shut[]) => isClosed(f, date)?.why ?? shut.find((s) => s.fields.includes(f.id) && s.from <= date && date <= s.to)?.why ?? null;

/** Every date of every slot, in order. */
export function days(slots: Slot[], fields: Field[], season: Pick<Season, "from" | "to">, shut: Shut[] = [], moves: Move[] = []): Day[] {
  const by = new Map(fields.map((f) => [f.id, f])), go = new Map(moves.map((m) => [`${m.slot}_${m.date}`, m.to])), out: Day[] = [];
  for (let date = season.from; date <= season.to; date = plus(date, 1)) { const d = weekday(date); for (const s of slots) {
    if (s.day !== d) continue; const id = `${s.id}_${date}`, m = go.get(id), base = { id, slot: s.id, want: s.want, league: s.league }, at = m ? { date: m.date, field: m.field, from: m.from, to: m.from + s.to - s.from, part: m.part, parts: m.parts } : { date, field: s.field, from: s.from, to: s.to, part: s.part, parts: s.parts }, f = by.get(at.field);
    out.push({ ...base, ...at, off: f ? offOn(f, at.date, shut) : "This field was removed", moved: !!m });
  } }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.from - b.from || a.field.localeCompare(b.field) || a.part - b.part);
}
/** Free places for one lost date, the nearest first. Only times at which the field is open, light, whole and empty. */
export function freeFor(day: Day, w: Want, all: Day[], fields: Field[], season: Season, shut: Shut[], from: string, most = 6): Move["to"][] {
  const long = day.to - day.from, out: (Move["to"] & { far: number })[] = [], busy = new Map<string, Day[]>();
  for (const d of all) if (!d.off && d.id !== day.id) { const k = `${d.field} ${d.date}`; busy.set(k, [...(busy.get(k) ?? []), d]); }
  for (let date = from > plus(day.date, -7) ? from : plus(day.date, -7); date <= plus(day.date, 21) && date <= season.to; date = plus(date, 1)) for (const f of fields) {
    const h = f.hours[weekday(date)]; if (!h || !takes(f, w) || offOn(f, date, shut)) continue;
    const parts = wide(f, w), end = Math.min(f.lights ? h.to : Math.min(h.to, season.dark), Math.max(w.to, day.to)) - long, here = busy.get(`${f.id} ${date}`) ?? []; let best: (Move["to"] & { far: number }) | null = null;
    // The same request can't be in two places at once.
    const own = all.filter((d) => d.want === w.id && w.teams === 1 && d.date === date && !d.off && d.id !== day.id);
    for (let t = Math.ceil(Math.max(h.from, w.from) / STEP) * STEP; t <= end; t += STEP) {
      if (own.length) break; const over = here.filter((d) => d.from < t + long && t < d.to); let part = -1;
      for (let p = 0; p + parts <= f.parts; p++) if (!over.some((b) => b.part < p + parts && p < b.part + b.parts)) { part = p; break; }
      if (part < 0) continue; const far = Math.abs(Date.parse(date) - Date.parse(day.date)) / DAY * 60 + Math.abs(t - day.from) + (w.days.includes(weekday(date)) ? 0 : 45) + (f.id === day.field ? 0 : 10);
      if (!best || far < best.far) best = { date, field: f.id, from: t, part, parts, far };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => a.far - b.far || a.field.localeCompare(b.field)).slice(0, most).map(({ far: _, ...x }) => x);
}
