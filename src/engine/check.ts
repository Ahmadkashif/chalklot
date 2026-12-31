// Looks a plan over without knowing how it was made. Used after every change by hand, and by the tests.
import { dates, isClosed } from "./places.ts";
import type { Slot, Town } from "./types.ts";

export type Fault = { slots: string[]; kind: "clash" | "closed" | "dark" | "sport" | "size" | "rest" | "limit" | "days"; text: string };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function check(t: Town, slots: Slot[], limits?: Map<string, number>): Fault[] {
  const out: Fault[] = [], field = new Map(t.fields.map((f) => [f.id, f])), want = new Map(t.wants.map((w) => [w.id, w])), name = new Map(t.leagues.map((l) => [l.id, l.name]));
  const rest = new Map<string, number>(), held = new Map<string, number>(), often = new Map<string, Slot[]>();
  slots.forEach((s, i) => {
    const f = field.get(s.field), w = want.get(s.want); if (!f || !w) return;
    const here = `${f.name}, ${DAYS[s.day]}`, h = f.hours[s.day], who = name.get(s.league) ?? "A league";
    if (!h || s.from < h.from || s.to > h.to) out.push({ slots: [s.id], kind: "closed", text: `${here}: the field is not open for all of ${who}'s time.` });
    else if (!f.lights && s.to > t.season.dark) out.push({ slots: [s.id], kind: "dark", text: `${here}: no lights, and ${who} would play in the dark.` });
    else { const all = dates(t.season, s.day); if (all.length && all.every((d) => isClosed(f, d))) out.push({ slots: [s.id], kind: "closed", text: `${here}: closed all season.` }); }
    if (!f.sports.includes(w.sport)) out.push({ slots: [s.id], kind: "sport", text: `${here}: this field is not for ${w.sport.toLowerCase()}.` });
    else if (f.size < w.size) out.push({ slots: [s.id], kind: "size", text: `${here}: the field is too small for ${w.name}.` });
    for (const o of slots.slice(i + 1)) if (o.field === s.field && o.day === s.day && o.from < s.to && s.from < o.to && o.part < s.part + s.parts && s.part < o.part + o.parts) out.push({ slots: [s.id, o.id], kind: "clash", text: `${here}: ${who} and ${name.get(o.league) ?? "another league"} at the same time.` });
    const hours = (s.to - s.from) / 60; rest.set(f.id, (rest.get(f.id) ?? 0) + (hours * s.parts) / f.parts); held.set(s.league, (held.get(s.league) ?? 0) + hours * s.parts);
    const k = `${s.want} ${s.day}`; often.set(k, [...(often.get(k) ?? []), s]);
  });
  for (const f of t.fields) if (f.most !== null && (rest.get(f.id) ?? 0) > f.most + 1e-6) out.push({ slots: slots.filter((s) => s.field === f.id).map((s) => s.id), kind: "rest", text: `${f.name}: ${Math.round(rest.get(f.id)! * 100) / 100} hours a week, and it can take ${f.most}.` });
  for (const l of t.leagues) { const top = limits?.get(l.id); if (top !== undefined && (held.get(l.id) ?? 0) > top + 1e-6) out.push({ slots: [], kind: "limit", text: `${l.name} has more hours than your policy lets one league hold.` }); }
  for (const [k, list] of often) { const w = want.get(k.split(" ")[0])!, most = Math.max(1, w.kind === "game" ? Math.floor(w.teams / 2) : w.teams); if (list.length > most) out.push({ slots: list.map((s) => s.id), kind: "days", text: `${w.name}: more times on ${DAYS[list[0].day]} than it has teams.` }); }
  return out;
}
