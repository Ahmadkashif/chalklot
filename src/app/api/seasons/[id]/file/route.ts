import { z } from "zod";
import { days } from "@/engine";
import { type ApprovalRow, readSeason, townOf } from "@/product/seasons";
import { readDepartment, readLeagues } from "@/product/town";
import { calendar, dayItems, sheet, slug } from "@/product/files";
import { lettersPdf, type Paper, weekPdf } from "@/product/sheet";
import { clock, DAYS, type Frozen, missText } from "@/product/view";
import { api, download } from "@/server/api";
import { notFound, Oops } from "@/server/errors";
const Ask = z.object({ as: z.enum(["week", "letters", "slots", "dates", "shares", "calendar"]), league: z.string().max(64).optional(), approval: z.string().max(64).optional() }), CSV = "text/csv; charset=utf-8";
/** A season as a file: as it is on the screen, or as it was when it was approved. */
export const GET = api(async ({ ws, req, params }) => {
  const v = readSeason(ws, params.id), { as, league, approval } = Ask.parse(Object.fromEntries(new URL(req.url).searchParams)), dep = readDepartment(ws); let frozen: Frozen = { doc: v.doc, town: townOf(v.doc, v.fields, v.leagues, v.entries), slots: v.doc.slots, shares: v.shares, misses: v.misses }, approved = v.same ? v.approved : null;
  if (approval) { const a = ws.data.get<ApprovalRow>("approval", approval, "That approval"); if (a.season_id !== v.id) throw notFound("That approval"); frozen = JSON.parse(a.state) as Frozen; approved = { id: a.id, number: a.number, by: a.by_name, at: a.created_at, reason: a.reason, faults: [], sentAt: a.sent_at }; }
  const { doc, town, slots } = frozen; if (!slots.length) throw new Oops(409, "The plan is empty. Make it first."); const x: Paper = { department: ws.name, ...dep, frozen, approved }, name = slug(`${ws.name} ${doc.name}`), who = (id: string) => town.leagues.find((l) => l.id === id)?.name ?? "", where = (id: string) => town.fields.find((f) => f.id === id)?.name ?? "", want = (id: string) => town.wants.find((w) => w.id === id);
  if (league && !town.leagues.some((l) => l.id === league)) throw notFound("That league");
  const some = slots.filter((s) => !league || s.league === league);
  switch (as) {
    case "week": return download(await weekPdf(x), `${name}-week.pdf`, "application/pdf", { inline: true });
    case "letters": { const rows = readLeagues(ws), list = town.leagues.filter((l) => (league ? l.id === league : town.wants.some((w) => w.league === l.id))).map((l) => ({ contact: "", email: "", ...rows.find((r) => r.id === l.id), ...l })); return download(await lettersPdf(x, list, approved?.sentAt ?? null), `${name}-${league ? slug(who(league)) : "letters"}.pdf`, "application/pdf", { inline: true }); }
    case "slots": return download(sheet(["Field", "Part", "Day", "Start", "End", "League", "For", "Sport"], some.map((s) => [where(s.field), s.parts === (town.fields.find((f) => f.id === s.field)?.parts ?? 1) ? "Whole field" : s.part + 1, DAYS[s.day], clock(s.from), clock(s.to), who(s.league), want(s.want)?.name ?? "", want(s.want)?.sport ?? ""])), `${name}-weekly.csv`, CSV);
    case "dates": return download(sheet(["Date", "Field", "Start", "End", "League", "For", "Note"], days(some, v.fields, doc, v.doc.shut, v.doc.moves).map((d) => [d.date, where(d.field), clock(d.from), clock(d.to), who(d.league), want(d.want)?.name ?? "", d.off ? `Closed: ${d.off}` : d.moved ? "Moved" : ""])), `${name}-dates.csv`, CSV);
    case "shares": return download(sheet(["League", "Group", "Players", "Residents", "Hours asked", "Share", "Hours given", "Not met"], town.leagues.map((l) => { const s = frozen.shares.find((y) => y.league === l.id)!; return [l.name, town.policy.groups.find((g) => g.id === l.group)?.name ?? "", l.players, l.residents, s.asked, Math.round(s.share * 100) / 100, s.given, frozen.misses.filter((m) => want(m.want)?.league === l.id).map((m) => `${want(m.want)!.name}, ${m.missing} missing: ${missText(m, town)}`).join(" ")]; })), `${name}-shares.csv`, CSV);
    case "calendar": return download(calendar(`${league ? who(league) : ws.name}, ${doc.name}`, dayItems(days(some, v.fields, doc, v.doc.shut, v.doc.moves), v.fields, (d) => (league ? `${want(d.want)?.name}` : `${who(d.league)}: ${want(d.want)?.name}`)), new Date()), `${name}${league ? `-${slug(who(league))}` : ""}.ics`, "text/calendar; charset=utf-8");
  }
});
