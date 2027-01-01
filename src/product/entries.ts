import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { dayOf, today } from "../server/zone.ts";
import { checkGames, type Day, days, drawGames, giveRefs, type Spot } from "../engine/index.ts";
import { type EntryRow, lastApproval, storeSeason, toEntry } from "./seasons.ts";
import type { GamesChange, WantFacts } from "./shapes.ts";
import { type Data, newId, readDepartment, readFields, type Ws } from "./town.ts";
import { type Answer, dateText, type Entry, type Frozen, type GamesDoc, missText, type Policy, type SeasonDoc, type Share, type Slot, type Want } from "./view.ts";

type Who = Pick<Ws, "id" | "data" | "record"> & { userName: string };
export const getEntry = (ws: Data, id: string) => { const row = ws.data.get<EntryRow>("entry", id, "That league's season"); return { row, entry: toEntry(row) }; };
const nameOf = (ws: Data, league: string) => ws.data.get<{ name: string }>("league", league).name;

/** Saves what a league asks for. A time in the plan stays only while the request it came from still has the same length and sport. */
export function saveAsk(ws: Who, id: string, wants: WantFacts[], note: string, by: string, link = false): Entry {
  return db().transaction(() => {
    const { row, entry } = getEntry(ws, id), season = ws.data.get<{ id: string; version: number; doc: string }>("season", row.season_id), doc = JSON.parse(season.doc) as SeasonDoc, name = nameOf(ws, row.league_id), fields = new Set(readFields(ws).map((f) => f.id));
    if (link && doc.due < today(ws)) throw new Oops(409, `Requests closed on ${dateText(doc.due)}. Please call the department.`); if (link && lastApproval(ws, season.id)) throw new Oops(409, "The plan for this season is approved, so this request can't be changed here. Please call the department.");
    const old = new Map(entry.wants.map((w) => [w.id, w]));
    const now: Want[] = wants.map((w) => ({ ...w, league: row.league_id, id: old.has(w.id) ? w.id : newId(), fields: w.fields.filter((f) => fields.has(f)), /** A league can't write its own history: only the department can. */ last: link ? (old.get(w.id)?.last ?? []) : w.last }));
    if (new Set(now.map((w) => w.id)).size !== now.length) throw new Oops(400, "Two requests came with the same number.");
    const next = ws.data.update<EntryRow>("entry", id, { wants: now, note, asked_at: new Date().toISOString(), asked_by: by });
    const gone = doc.slots.filter((s) => { if (s.league !== row.league_id) return false; const a = old.get(s.want), b = now.find((w) => w.id === s.want); return !b || !a || a.minutes !== b.minutes || a.kind !== b.kind || a.sport !== b.sport || a.size !== b.size; });
    if (gone.length) storeSeason(ws, { id: season.id, version: season.version, doc }, { ...doc, slots: doc.slots.filter((s) => !gone.includes(s)) }, `${name} changed its request, ${gone.length} ${gone.length === 1 ? "time" : "times"} removed`);
    ws.record("request.saved", `${name}, ${doc.name}`, entry.wants, now); return toEntry(next);
  })();
}
/** A league's yes, or its appeal, to the newest letter. */
export function answerLetter(ws: Who, id: string, ok: boolean, text: string): Answer {
  return db().transaction(() => {
    const { row, entry } = getEntry(ws, id), a = lastApproval(ws, row.season_id, true); if (!a) throw new Oops(409, "There is no letter to answer yet."); if (!ok && text.length < 10) throw new Oops(400, "Please say what is wrong, so that the department can look at it.");
    if (entry.answer?.number === a.number && (entry.answer.ok || entry.answer.reply)) throw new Oops(409, "This letter is answered already. Please call the department if something has changed.");
    const answer: Answer = { number: a.number, ok, text, by: ws.userName, at: new Date().toISOString(), reply: "", replyBy: "", replyAt: "" }; ws.data.update("entry", id, { answer }); ws.record(ok ? "letter.accepted" : "letter.appealed", nameOf(ws, row.league_id), null, text || undefined); return answer;
  })();
}
export function replyTo(ws: Who, id: string, reply: string): Entry {
  const { row, entry } = getEntry(ws, id); if (!entry.answer || entry.answer.ok) throw new Oops(409, "This league has not appealed."); if (!reply) throw new Oops(400, "Write your answer first.");
  const next = ws.data.update<EntryRow>("entry", id, { answer: { ...(JSON.parse(row.answer!) as Answer), reply, replyBy: ws.userName, replyAt: new Date().toISOString() } }); ws.record("appeal.answered", nameOf(ws, row.league_id), null, reply); return toEntry(next);
}
export function addEntry(ws: Ws, season_id: string, league_id: string) {
  const s = ws.data.get<{ name: string }>("season", season_id, "That season"), name = nameOf(ws, league_id); if (ws.data.list("entry", { where: { season_id, league_id } }).length) throw new Oops(409, `${name} is in this season already.`);
  const row = ws.data.insert<EntryRow>("entry", { season_id, league_id }); ws.record("league.joined", `${name}, ${s.name}`); return toEntry(row);
}
export function removeEntry(ws: Ws, id: string) {
  const { row } = getEntry(ws, id), doc = JSON.parse(ws.data.get<{ doc: string }>("season", row.season_id).doc) as SeasonDoc; if (doc.slots.some((s) => s.league === row.league_id)) throw new Oops(409, "This league has places in the plan. Remove them first."); ws.data.remove("entry", id); ws.record("league.left", `${nameOf(ws, row.league_id)}, ${doc.name}`);
}

/** What one league may see: its own request, its own places, and why it didn't get more. Other leagues are not named. */
export type LeagueView = {
  entry: Entry; league: { name: string; contact: string; players: number; residents: number; group: string }; season: Pick<SeasonDoc, "name" | "from" | "to" | "due">; open: boolean; fields: { id: string; name: string; sports: string[] }[]; sports: string[];
  letter: { number: number; at: string; until: string; slots: Slot[]; share: Share; misses: { want: string; missing: number; text: string; offers: Slot[] | { field: string; day: number; from: number }[] }[]; wants: Want[]; policy: Policy; group: string; changed: boolean } | null;
  days: Day[]; /** The day it is for the department. */ today: string; contact: string;
};
export function leagueView(ws: Data, id: string): LeagueView {
  const { row, entry } = getEntry(ws, id), doc = JSON.parse(ws.data.get<{ doc: string }>("season", row.season_id).doc) as SeasonDoc, all = readFields(ws), a = lastApproval(ws, row.season_id, true), dep = readDepartment(ws);
  const l = ws.data.get<{ name: string; contact: string; players: number; residents: number; policy_group: string }>("league", row.league_id), group = (p: Policy, g: string) => p.groups.find((x) => x.id === g)?.name ?? ""; let letter: LeagueView["letter"] = null, list: Day[] = [];
  if (a) {
    const f = JSON.parse(a.state) as Frozen, mine = f.slots.filter((s) => s.league === row.league_id), wants = f.town.wants.filter((w) => w.league === row.league_id), share = f.shares.find((s) => s.league === row.league_id) ?? { league: row.league_id, asked: 0, share: 0, limit: 0, given: 0 };
    letter = { number: a.number, at: dayOf({ id: a.workspace_id }, a.sent_at!), until: a.appeal_by!, slots: mine, share, wants, policy: f.town.policy, group: group(f.town.policy, f.town.leagues.find((x) => x.id === row.league_id)?.group ?? ""), misses: f.misses.filter((m) => wants.some((w) => w.id === m.want)).map((m) => ({ want: m.want, missing: m.missing, text: missText({ ...m, holders: [] }, f.town), offers: m.offers })), changed: false };
    list = days(mine, all, f.doc, doc.shut, doc.moves);
  }
  const used = new Set([...entry.wants.flatMap((w) => w.fields), ...(letter?.slots.map((s) => s.field) ?? []), ...list.map((d) => d.field)]), sports = [...new Set(all.flatMap((f) => f.sports))].sort();
  return { entry, league: { name: l.name, contact: l.contact, players: l.players, residents: l.residents, group: group(doc.policy, l.policy_group) }, season: { name: doc.name, from: doc.from, to: doc.to, due: doc.due }, today: today({ id: row.workspace_id }), open: doc.due >= today({ id: row.workspace_id }) && !lastApproval(ws, row.season_id), fields: all.filter((f) => used.has(f.id) || !letter).map(({ id, name, sports }) => ({ id, name, sports })), sports, letter, days: list, contact: dep.contact };
}
/** The dates on which a league can play, after closures and moves. */
export const spotsOf = (v: Pick<LeagueView, "days" | "letter">): Spot[] => { const games = new Set(v.letter?.wants.filter((w) => w.kind === "game").map((w) => w.id)); return v.days.filter((d) => !d.off && games.has(d.want)).map(({ id, field, date, from, to }) => ({ id, field, date, from, to })); };

export function changeGames(ws: Who, id: string, c: GamesChange): Entry {
  return db().transaction(() => {
    const v = leagueView(ws, id), name = v.league.name, spots = spotsOf(v), old = v.entry.games, save = (g: GamesDoc | null, what: string) => { const next = ws.data.update<EntryRow>("entry", id, { games: g && { ...g, at: new Date().toISOString() } }); ws.record(what, `${name}, ${v.season.name}`); return toEntry(next); };
    if (c.do === "drop") return save(null, "games.removed");
    if (!v.letter) throw new Oops(409, "The games come after the plan is approved and sent."); if (!spots.length) throw new Oops(409, "This league has no game times in the plan.");
    const refs = (g: Omit<GamesDoc, "at" | "by">): GamesDoc => ({ ...g, at: "", by: g.refs.length ? giveRefs(g.teams, spots, g.games, g.refs, g.need).by : {} });
    if (c.do === "draw") {
      const sizes = new Map<string, number>(); for (const t of c.teams) sizes.set(t.division, (sizes.get(t.division) ?? 0) + 1); const alone = [...sizes].find(([, n]) => n < 2); if (alone) throw new Oops(400, `${alone[0] || "One division"} has only one team. A division needs two.`);
      const want = (c.teams.length * c.each) / 2; if (want > 1500) throw new Oops(400, "1,500 games is the most one league can build here.");
      return save(refs({ teams: c.teams, each: c.each, games: drawGames(c.teams, spots, c.each).games, refs: old?.refs ?? [], need: old?.need ?? 1 }), "games.made");
    }
    if (!old) throw new Oops(409, "Build the games first.");
    if (c.do === "refs") return save(refs({ ...old, refs: c.refs, need: c.need }), "referees.changed");
    if (c.do === "again") { const got = drawGames(old.teams, spots, old.each, old.games.map((g) => (g.spot && !spots.some((s) => s.id === g.spot) ? { ...g, spot: null } : g))); if (JSON.stringify(got.games.map((g) => [g.id, g.spot]).sort()) === JSON.stringify(old.games.map((g) => [g.id, g.spot]).sort())) throw new Oops(409, "There is no free game time for the games that are left."); return save(refs({ ...old, games: got.games }), "games.moved"); }
    const game = old.games.find((g) => g.id === c.game); if (!game) throw new Oops(404, "That game does not exist any more."); if (c.spot && !spots.some((s) => s.id === c.spot)) throw new Oops(409, "That time is not free any more.");
    const other = c.spot ? old.games.find((g) => g.spot === c.spot && g !== game) : undefined, games = old.games.map((g) => (g === game ? { ...g, spot: c.spot } : g === other ? { ...g, spot: game.spot } : g)), text = (t: string) => old.teams.find((x) => x.id === t)?.name ?? t;
    const bad = checkGames(old.teams, spots, games).find((x) => [x.game, x.other].includes(game.id) || (other && [x.game, x.other].includes(other.id)));
    if (bad) { const b = games.find((g) => g.id === (bad.game === game.id ? bad.other : bad.game))!; throw new Oops(409, bad.kind === "coach" ? `A coach would be in two places: ${text(b.home)} against ${text(b.away)} is at the same time.` : `${text(b.home)} against ${text(b.away)} is on the same day, so a team would play twice.`); }
    return save(refs({ ...old, games }), "games.moved");
  })();
}
