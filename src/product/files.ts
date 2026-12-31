// Spreadsheet and calendar text. No server code, so the browser can make them too.
import { clock, type Day, type Field, type Game, type Team } from "./view.ts";
const cell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
/** The first mark makes Excel read accents correctly. */
export const sheet = (cols: string[], rows: (string | number)[][]) => `\ufeff${[cols, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
export type Item = { id: string; title: string; where: string; date: string; from: number; to: number; note?: string };
const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), two = (n: number) => String(n).padStart(2, "0"), at = (d: string, t: number) => `${d.replaceAll("-", "")}T${two(Math.floor(t / 60))}${two(t % 60)}00`;
/** Lines of a calendar file are at most 75 bytes long. */
const fold = (l: string) => { const b = new TextEncoder().encode(l); if (b.length <= 75) return l; const out: string[] = []; let part = "", n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 73) { out.push(part); part = ""; n = 0; } part += c; n += k; } return [...out, part].join("\r\n "); };
/** Times are local to the field, whatever the reader's time zone. */
export const calendar = (name: string, items: Item[], stamp: Date) => { const now = stamp.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""); return [`BEGIN:VCALENDAR`, "VERSION:2.0", "PRODID:-//Chalklot//Season//EN", `X-WR-CALNAME:${esc(name)}`, ...items.flatMap((i) => ["BEGIN:VEVENT", `UID:${i.id}@chalklot`, `DTSTAMP:${now}`, `DTSTART:${at(i.date, i.from)}`, `DTEND:${at(i.date, i.to)}`, `SUMMARY:${esc(i.title)}`, `LOCATION:${esc(i.where)}`, ...(i.note ? [`DESCRIPTION:${esc(i.note)}`] : []), "END:VEVENT"]), "END:VCALENDAR", ""].map(fold).join("\r\n"); };
type Names = Pick<Field, "id" | "name">[];
const on = (f: Names, id: string) => f.find((x) => x.id === id)?.name ?? "";
export const dayItems = (days: Day[], fields: Names, title: (d: Day) => string): Item[] => days.filter((d) => !d.off).map((d) => ({ id: d.id, title: title(d), where: on(fields, d.field), date: d.date, from: d.from, to: d.to, note: d.moved ? "Moved from another day" : undefined }));
export function gameItems(games: Game[], teams: Team[], days: Day[], fields: Names, only?: string): Item[] {
  const by = new Map(days.map((d) => [d.id, d])), name = (t: string) => teams.find((x) => x.id === t)?.name ?? t;
  return games.flatMap((g) => { const d = g.spot && by.get(g.spot); return d && !d.off && (!only || g.home === only || g.away === only) ? [{ id: `${g.id}-${d.id}`, title: `${name(g.home)} against ${name(g.away)}`, where: on(fields, d.field), date: d.date, from: d.from, to: d.to, note: g.division }] : []; }).sort((a, b) => a.date.localeCompare(b.date) || a.from - b.from);
}
export const gameSheet = (games: Game[], teams: Team[], days: Day[], fields: Names, refs: (g: Game) => string) => { const by = new Map(days.map((d) => [d.id, d])), name = (t: string) => teams.find((x) => x.id === t)?.name ?? t; return sheet(["Date", "Start", "End", "Field", "Division", "Home", "Away", "Referees"], games.map((g) => { const d = g.spot ? by.get(g.spot) : undefined, ok = d && !d.off; return [ok ? d.date : "No place yet", ok ? clock(d.from) : "", ok ? clock(d.to) : "", ok ? on(fields, d.field) : "", g.division, name(g.home), name(g.away), refs(g)]; })); };
export const slug = (s: string) => s.normalize("NFD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "file";
