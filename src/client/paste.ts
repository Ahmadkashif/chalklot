import type { FieldFacts, LeagueFacts } from "@/product/shapes";
export const SPORTS = ["Baseball", "Cricket", "Flag football", "Football", "Lacrosse", "Rugby", "Soccer", "Softball"];
const SIZE: Record<string, 1 | 2 | 3> = { small: 1, mini: 1, middle: 2, medium: 2, full: 3, large: 3, big: 3 };
/** Reads fields from a pasted list: a name, then sports, a size and lights in any order. The hours are the same for all of them. */
export function readFieldList(text: string, hours: FieldFacts["hours"]): { fields: FieldFacts[]; unread: string[] } {
  const fields: FieldFacts[] = [], unread: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue; const [name = "", ...rest] = line.split(/\t|;|,/).map((s) => s.trim().replace(/^"|"$/g, "").trim()); if (/^(name|field|fields|park|facility)$/i.test(name) && !fields.length) continue;
    const f: FieldFacts = { name: name.slice(0, 80), sports: [], size: 3, lights: false, hours, parts: 1, most: null, closed: [] }; let bad = !name;
    for (const p of rest.flatMap((s) => s.split(/\s*(?:\/|\+|&|\band\b)\s*/i)).map((s) => s.toLowerCase().trim()).filter(Boolean)) {
      const sport = SPORTS.find((s) => s.toLowerCase() === p), size = SIZE[p.replace(/[ -]?(size|sized|field)$/, "")];
      if (sport) { if (!f.sports.includes(sport)) f.sports.push(sport); } else if (size) f.size = size; else if (/^(lights?|lit|with lights|yes|y)$/.test(p)) f.lights = true; else if (!/^(no lights?|unlit|without lights|no|n)$/.test(p)) bad = true;
    }
    if (f.sports.length && !bad) fields.push(f); else unread.push(line.trim());
  }
  return { fields, unread };
}
/** Reads leagues from a pasted list or spreadsheet: a name, then players and residents, an email address, a contact and a group in any order. A line without a group gets `rest`. A line with a part we can't place is handed back. */
export function readLeagueList(text: string, groups: { id: string; name: string }[], rest = ""): { leagues: LeagueFacts[]; unread: string[] } {
  const leagues: LeagueFacts[] = [], unread: string[] = [], group = (s: string) => groups.find((g) => g.name.toLowerCase() === s.toLowerCase() || g.id.toLowerCase() === s.toLowerCase());
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue; const parts = line.split(/\t|;|,(?!\d{3}\b)/).map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean); if (/^(name|league|organization|club)$/i.test(parts[0] ?? "") && !leagues.length) continue;
    const l: LeagueFacts = { name: "", contact: "", email: "", group: "", players: 0, residents: 0 }, n: number[] = []; let bad = false;
    for (const p of parts) {
      const number = p.replace(/,/g, "");
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p) && !l.email) l.email = p; else if (/^\d{1,6}$/.test(number) && n.length < 2) n.push(Number(number)); else if (!l.name && /\p{L}/u.test(p)) l.name = p.slice(0, 80); else if (group(p) && !l.group) l.group = group(p)!.id; else if (!l.contact && /\p{L}/u.test(p) && !/\d/.test(p)) l.contact = p.slice(0, 80); else bad = true;
    }
    if (n.length) { l.players = n[0]; l.residents = n[1] ?? n[0]; } if (l.residents > l.players) bad = true;
    l.group ||= rest; if (l.name && !bad) leagues.push(l); else unread.push(line.trim());
  }
  return { leagues, unread };
}
