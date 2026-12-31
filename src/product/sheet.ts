import { readFileSync } from "node:fs";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import { Oops } from "../server/errors.ts";
import { clock, dateText, DAYS, type Field, type Frozen, type GamesDoc, hoursText, type LeagueRow, missText, num, placeText, type Slot, span, wantText, WEEK } from "./view.ts";
import type { Day } from "../engine/index.ts";

const font = (name: string) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "src/product/fonts", `ChalklotSheet-${name}.ttf`));
const INK = "#14281C", MAIN = "#17603F", PALE = "#E9F1EA", LINE = "#BFD2C4";
type PDF = InstanceType<typeof PDFDocument>;
export type Paper = { department: string; contact: string; appealDays: number; frozen: Frozen; approved: { number: number; by: string; at: string } | null };
async function make(title: string, body: (d: PDF) => void, all: unknown, layout: "portrait" | "landscape" = "portrait"): Promise<Uint8Array<ArrayBuffer>> {
  const d = new PDFDocument({ size: "LETTER", layout, margins: { top: 48, left: 48, right: 48, bottom: 48 }, bufferPages: true, info: { Title: title, Creator: "Chalklot" }, lang: "en" }), parts: Buffer[] = [], done = new Promise<void>((ok, no) => { d.on("data", (b: Buffer) => parts.push(b)); d.on("end", () => ok()); d.on("error", no); });
  d.registerFont("r", font("Regular")).registerFont("b", font("Bold")).font("r").fillColor(INK);
  const f = (d as unknown as { _font: { font: { hasGlyphForCodePoint(c: number): boolean } } })._font.font, odd = [...new Set(JSON.stringify(all).replace(/\\[nrt]/g, " "))].filter((c) => c > " " && !f.hasGlyphForCodePoint(c.codePointAt(0)!));
  if (odd.length) throw new Oops(422, `The PDF can't show these characters: ${odd.slice(0, 8).join(" ")}. Change them, or print the page from your browser.`);
  body(d); const pages = d.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) { d.switchToPage(i); d.page.margins.bottom = 0; d.font("r").fontSize(8).fillColor(INK).text(`${title}. Page ${i + 1} of ${pages.count}`, 48, d.page.height - 30, { width: d.page.width - 96, lineBreak: false }); }
  d.end(); await done; return new Uint8Array(Buffer.concat(parts));
}
const width = (d: PDF) => d.page.width - 96, room = (d: PDF, h: number) => { if (d.y + h > d.page.height - 52) d.addPage(); };
type Col = { w: number; t: string; right?: boolean };
function table(d: PDF, cols: Col[], rows: string[][], size = 9.5) {
  const all = width(d), sum = cols.reduce((n, c) => n + c.w, 0), ws = cols.map((c) => (c.w / sum) * all), pad = 5;
  const line = (cells: string[], face: "r" | "b", fill?: string) => {
    d.font(face).fontSize(size); const h = Math.max(...cells.map((c, i) => d.heightOfString(c || " ", { width: ws[i] - pad * 2 }))) + 8; if (d.y + h > d.page.height - 52) { d.addPage(); if (!fill) line(cols.map((c) => c.t), "b", PALE); d.font(face).fontSize(size); }
    const y = d.y; let x = 48; if (fill) d.rect(48, y, all, h).fill(fill); d.fillColor(INK); cells.forEach((c, i) => { d.text(c, x + pad, y + 5, { width: ws[i] - pad * 2, align: cols[i].right ? "right" : "left" }); x += ws[i]; });
    d.moveTo(48, y + h).lineTo(48 + all, y + h).lineWidth(0.5).stroke(LINE); d.y = y + h; d.x = 48;
  };
  room(d, 60); line(cols.map((c) => c.t), "b", PALE); for (const r of rows) line(r, "r");
}
const head = (d: PDF, t: string) => { room(d, 90); d.moveDown(0.9); d.font("b").fontSize(13).fillColor(MAIN).text(t, 48, d.y); d.moveDown(0.35); d.font("r").fontSize(10.5).fillColor(INK); };
/** Four lines of a touchline and a corner arc: the same corner as in the logo. */
const corner = (d: PDF) => { d.rect(0, 0, d.page.width, 12).fill(MAIN); };
const partText = (s: Pick<Slot, "part" | "parts">, f?: Field) => (!f || f.parts === 1 || s.parts === f.parts ? "" : `, part ${s.part + 1}`);

/** The week of every field, one block for each field. */
export function weekPdf(x: Paper): Promise<Uint8Array<ArrayBuffer>> {
  const { doc, town, slots } = x.frozen, name = new Map(town.leagues.map((l) => [l.id, l.name])), want = new Map(town.wants.map((w) => [w.id, w]));
  return make(`${x.department}: ${doc.name}`, (d) => {
    corner(d); d.font("b").fontSize(22).fillColor(MAIN).text(doc.name, 48, 40); d.font("r").fontSize(10.5).fillColor(INK).text(`${x.department}. ${dateText(doc.from)} to ${dateText(doc.to)}, the same places every week.`); d.moveDown(0.2).font("b").text(x.approved ? `Plan ${x.approved.number}, approved by ${x.approved.by} on ${dateText(x.approved.at.slice(0, 10))}.` : "Draft. Nobody has approved this plan yet.");
    for (const f of [...town.fields].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))) {
      const mine = slots.filter((s) => s.field === f.id); if (!mine.length) continue; const ws = width(d) / 7, h = Math.max(...WEEK.map((day) => mine.filter((s) => s.day === day).length)) * 25 + 18; room(d, Math.min(h + 30, d.page.height - 110)); d.moveDown(0.7); d.font("b").fontSize(12).fillColor(MAIN).text(f.name, 48, d.y); let y = d.y + 3;
      if (y + h > d.page.height - 52) { d.addPage(); y = 48; }
      WEEK.forEach((day, i) => { const left = 48 + i * ws, open = f.hours[day]; d.rect(left, y, ws - 3, h).fill(PALE); d.font("b").fontSize(8.5).fillColor(INK).text(DAYS[day], left + 4, y + 4, { width: ws - 10, lineBreak: false }); if (!open) d.font("r").fontSize(8).text("Closed", left + 4, y + 17); mine.filter((s) => s.day === day).sort((a, b) => a.from - b.from || a.part - b.part).forEach((s, k) => { const top = y + 17 + k * 25; d.rect(left + 2, top, ws - 7, 23).fill("#fff"); let size = 8.2; const who = `${name.get(s.league)}`; d.font("b").fontSize(size); while (size > 5.5 && d.widthOfString(who) > ws - 14) d.fontSize((size -= 0.3)); d.fillColor(INK).text(who, left + 5, top + 3, { width: ws - 10, height: 10, ellipsis: true, lineBreak: false }); d.font("r").fontSize(7.4).text(`${span(s.from, s.to)}${want.get(s.want)?.kind === "game" ? ", games" : partText(s, f)}`, left + 5, top + 13, { width: ws - 10, height: 9, lineBreak: false }); }); });
      d.y = y + h; d.x = 48;
    }
    d.addPage(); head(d, "Hours a week for each league"); table(d, [{ w: 4, t: "League" }, { w: 3, t: "Group" }, { w: 1.3, t: "Players", right: true }, { w: 1.4, t: "Residents", right: true }, { w: 1.3, t: "Asked", right: true }, { w: 1.3, t: "Share", right: true }, { w: 1.3, t: "Gets", right: true }], town.leagues.map((l) => { const s = x.frozen.shares.find((y) => y.league === l.id)!; return [l.name, town.policy.groups.find((g) => g.id === l.group)?.name ?? "No group", String(l.players), String(l.residents), num(s.asked), num(s.share), num(s.given)]; }));
    if (x.frozen.misses.length) { head(d, "Requests that were not met in full"); table(d, [{ w: 3, t: "League" }, { w: 3, t: "Request" }, { w: 1.2, t: "Missing", right: true }, { w: 6, t: "Why" }], x.frozen.misses.map((m) => { const w = want.get(m.want)!; return [name.get(w.league) ?? "", w.name, String(m.missing), missText(m, town)]; })); }
  }, [x.department, doc.name, town.fields.map((f) => f.name), town.leagues.map((l) => l.name), town.wants.map((w) => w.name), town.policy.groups, x.approved?.by], "landscape");
}
/** One letter for each league: what it gets, its share, and why not more. */
export function lettersPdf(x: Paper, leagues: LeagueRow[], sentAt: string | null): Promise<Uint8Array<ArrayBuffer>> {
  const { doc, town, slots, shares, misses } = x.frozen, p = town.policy, until = sentAt && dateText(new Date(Date.parse(sentAt.slice(0, 10)) + x.appealDays * 86400000).toISOString().slice(0, 10));
  return make(`${x.department}: letters for ${doc.name}`, (d) => leagues.forEach((l, i) => {
    if (i) d.addPage(); const s = shares.find((y) => y.league === l.id)!, mine = slots.filter((y) => y.league === l.id).sort((a, b) => WEEK.indexOf(a.day) - WEEK.indexOf(b.day) || a.from - b.from), wants = town.wants.filter((w) => w.league === l.id), short = misses.filter((m) => wants.some((w) => w.id === m.want)), group = p.groups.find((g) => g.id === town.leagues.find((y) => y.id === l.id)?.group)?.name;
    corner(d); d.font("b").fontSize(11).fillColor(INK).text(x.department, 48, 40); d.font("r").fontSize(10); if (x.contact) d.text(x.contact); if (sentAt) d.text(dateText(sentAt.slice(0, 10))); d.moveDown(1).font("b").fontSize(20).fillColor(MAIN).text(`${l.name}: your fields for ${doc.name}`, { width: width(d) }).moveDown(0.4);
    d.font("r").fontSize(11).fillColor(INK).text(`${l.contact ? `Dear ${l.contact},\n\n` : ""}You asked for ${hoursText(s.asked)} a week and get ${num(s.given)}. ${mine.length ? "The places below are yours every week" : "There is no place for you this season"} from ${dateText(doc.from)} to ${dateText(doc.to)}.`); if (!x.approved) d.moveDown(0.4).font("b").text("Draft. Nobody has approved this plan yet.").font("r");
    if (mine.length) { head(d, "Your places"); table(d, [{ w: 2, t: "Day" }, { w: 3, t: "Time" }, { w: 4, t: "Field" }, { w: 4, t: "For" }], mine.map((y) => { const f = town.fields.find((z) => z.id === y.field); return [DAYS[y.day], span(y.from, y.to), `${f?.name ?? ""}${partText(y, f)}`, wants.find((w) => w.id === y.want)?.name ?? ""]; }), 10); }
    head(d, "How your share was worked out"); d.text(`${group ? `Priority group: ${group}. ` : "You are in none of the policy's priority groups, so you come after them. "}${{ residents: `Inside a group, hours are shared by the number of residents. You have ${l.residents.toLocaleString("en-US")}.`, players: `Inside a group, hours are shared by the number of players. You have ${l.players.toLocaleString("en-US")}.`, equal: "Inside a group, every league has the same share." }[p.by]} This gives you ${hoursText(s.share)} a week, never more than you asked for.${p.cap !== null ? ` No league may hold more than ${Math.round(p.cap * 100)}% of the hours.` : ""}`);
    if (short.length) { head(d, "What we could not give you, and why"); for (const m of short) { const w = wants.find((y) => y.id === m.want)!; room(d, 60); d.font("b").fontSize(10.5).text(`${w.name}: ${m.missing} missing`).font("r").text(`You asked for ${wantText(w)}. ${missText({ ...m, holders: [] }, town)}${m.offers.length ? ` Free when the plan was made, but outside the days or hours you asked for: ${m.offers.map((o) => placeText(o, town.fields)).join("; ")}.` : ""}`).moveDown(0.4); } }
    head(d, "Do you agree?"); d.text(`Accept or appeal on the page behind your link${until ? ` by ${until}` : ` within ${x.appealDays} days of this letter`}.${x.contact ? ` Questions: ${x.contact}.` : ""}`); if (x.approved) d.moveDown(0.8).text(`Plan ${x.approved.number}, approved by ${x.approved.by} on ${dateText(x.approved.at.slice(0, 10))}.`);
  }), [x.department, x.contact, doc.name, leagues.map((l) => [l.name, l.contact]), town.fields.map((f) => f.name), town.wants.map((w) => w.name), p.groups, x.approved?.by]);
}
/** A league's games by date, with its referees. */
export function gamesPdf(league: string, season: string, g: GamesDoc, days: Day[], fields: Pick<Field, "id" | "name">[]): Promise<Uint8Array<ArrayBuffer>> {
  const by = new Map(days.map((d) => [d.id, d])), team = (t: string) => g.teams.find((x) => x.id === t)?.name ?? t, rows = g.games.map((x) => ({ x, d: x.spot ? by.get(x.spot) : undefined })), on = rows.filter((r) => r.d && !r.d.off).sort((a, b) => a.d!.date.localeCompare(b.d!.date) || a.d!.from - b.d!.from), open = rows.filter((r) => !r.d || r.d.off);
  const line = ({ x, d }: (typeof rows)[0]) => [d ? clock(d.from) : "", d ? (fields.find((f) => f.id === d.field)?.name ?? "") : "", x.division, team(x.home), team(x.away), (g.by[x.id] ?? []).map((r) => g.refs.find((y) => y.id === r)?.name).join(", ")], cols = [{ w: 1.2, t: "Start" }, { w: 3, t: "Field" }, { w: 1.6, t: "Division" }, { w: 2.6, t: "Home" }, { w: 2.6, t: "Away" }, { w: 3, t: "Referees" }];
  return make(`${league}: games, ${season}`, (d) => { corner(d); d.font("b").fontSize(20).fillColor(MAIN).text(`${league}: games`, 48, 40); d.font("r").fontSize(10.5).fillColor(INK).text(`${season}. ${on.length} games.`); for (const date of [...new Set(on.map((r) => r.d!.date))]) { head(d, dateText(date)); table(d, cols, on.filter((r) => r.d!.date === date).map(line)); } if (open.length) { head(d, "Without a place"); table(d, cols, open.map((r) => ["", "", ...line({ x: r.x, d: undefined }).slice(2)])); } }, [league, season, g.teams, g.refs, fields.map((f) => f.name)]);
}
