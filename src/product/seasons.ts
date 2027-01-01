import { db } from "../server/db.ts";
import { sendMail } from "../server/email.ts";
import { Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import { makeShare } from "../server/share.ts";
import { dayOf, today } from "../server/zone.ts";
import { Board, check, days, type Field, freeFor, makePlan, offOn, type Plan, plus, PRESETS, type Slot, takes, type Town, type Want, weekday, wide } from "../engine/index.ts";
import type { SeasonChange, NewSeason } from "./shapes.ts";
import { type Data, newId, readDepartment, readFields, readLeagues, type Ws } from "./town.ts";
import { type Answer, type Approval, clock, dateText, DAYS, type Entry, type Frozen, type GamesDoc, num, planPart, type SeasonDoc, type SeasonView } from "./view.ts";
import type { z } from "zod";

export type SeasonRow = { id: string; name: string; starts: string; version: number; doc: string };
export type EntryRow = { id: string; workspace_id: string; season_id: string; league_id: string; wants: string; note: string; asked_at: string | null; asked_by: string; answer: string | null; games: string | null };
type StepRow = { id: string; version: number; label: string; by_name: string; doc: string | null; undone: number; created_at: string };
export type ApprovalRow = { id: string; workspace_id: string; season_id: string; number: number; by_name: string; reason: string; faults: string; state: string; sent_at: string | null; appeal_by: string | null; created_at: string };
const WHAT = "That season";

/** A time as the day it was for the department, which is what every page and file shows. */
const dayIn = (r: { workspace_id: string }, at: string) => dayOf({ id: r.workspace_id }, at);
const answerOf = (r: EntryRow): Answer | null => { if (!r.answer) return null; const a = JSON.parse(r.answer) as Answer; return { ...a, at: dayIn(r, a.at), replyAt: a.replyAt && dayIn(r, a.replyAt) }; };
export const toEntry = (r: EntryRow): Entry => ({ id: r.id, league: r.league_id, wants: JSON.parse(r.wants), note: r.note, askedAt: r.asked_at && dayIn(r, r.asked_at), askedBy: r.asked_by, answer: answerOf(r), games: r.games ? JSON.parse(r.games) as GamesDoc : null });
export const toApproval = (a: ApprovalRow): Approval => ({ id: a.id, number: a.number, by: a.by_name, at: dayIn(a, a.created_at), reason: a.reason, faults: JSON.parse(a.faults), sentAt: a.sent_at && dayIn(a, a.sent_at), appealBy: a.appeal_by });
export const lastApproval = (ws: Data, season_id: string, sent = false) => ws.data.list<ApprovalRow>("approval", { where: { season_id }, order: "number", desc: true, limit: 50 }).find((a) => !sent || a.sent_at);
export const readEntries = (ws: Data, season_id: string) => ws.data.list<EntryRow>("entry", { where: { season_id } }).map(toEntry);

/** Only requests that were sent in count. */
export function townOf(doc: SeasonDoc, fields: Field[], leagues: Town["leagues"], entries: Entry[]): Town {
  return { fields, leagues: leagues.filter((l) => entries.some((e) => e.league === l.id)).map(({ id, name, group, players, residents }) => ({ id, name, group, players, residents })), wants: entries.filter((e) => e.askedAt).flatMap((e) => e.wants), policy: doc.policy, season: { from: doc.from, to: doc.to, dark: doc.dark } };
}
const kept = new Map<string, Plan>();
/** Shares, reasons and faults of a plan as it stands. Kept, because pages ask for the same one many times. */
function look(t: Town, slots: Slot[]): Plan {
  const key = JSON.stringify([t, slots]); let p = kept.get(key);
  if (!p) { p = makePlan(t, slots, true); if (kept.size > 40) kept.delete(kept.keys().next().value!); kept.set(key, p); }
  return p;
}
export function readSeason(ws: Data, id: string): SeasonView {
  const row = ws.data.get<SeasonRow>("season", id, WHAT), doc = JSON.parse(row.doc) as SeasonDoc, fields = readFields(ws), entries = readEntries(ws, id), leagues = readLeagues(ws).filter((l) => entries.some((e) => e.league === l.id));
  const t = townOf(doc, fields, leagues, entries), wants = new Set(t.wants.map((w) => w.id)); doc.slots = doc.slots.filter((s) => wants.has(s.want) && fields.some((f) => f.id === s.field));
  const p = look(t, doc.slots), a = lastApproval(ws, id), steps = ws.data.list<StepRow>("season_step", { where: { season_id: id }, order: "version", desc: true, limit: 40 }); let same = false;
  if (a) { const f = JSON.parse(a.state) as Frozen; same = planPart({ fields: f.town.fields, doc: f.doc, wants: f.town.wants }) === planPart({ fields, doc, wants: t.wants }); }
  return {
    id, version: row.version, doc, fields, leagues, entries, shares: p.shares, misses: p.misses, hours: p.hours, faults: check(t, doc.slots, new Map(p.shares.map((s) => [s.league, s.limit]))), approved: a ? toApproval(a) : null, same,
    undo: steps.find((s) => !s.undone && s.doc)?.label ?? null, steps: steps.map((s) => ({ label: s.label, by: s.by_name, at: s.created_at, undone: !!s.undone })),
  };
}
export type SeasonLine = { id: string; name: string; from: string; to: string; due: string; leagues: number; asked: number; slots: number; missing: number; faults: number; approved: boolean; same: boolean; sent: boolean; appeals: number; accepted: number };
export function listSeasons(ws: Data): SeasonLine[] {
  return ws.data.list<SeasonRow>("season", { order: "starts", desc: true }).map((r) => { const v = readSeason(ws, r.id), n = v.approved?.number; return { id: r.id, name: r.name, from: v.doc.from, to: v.doc.to, due: v.doc.due, leagues: v.entries.length, asked: v.entries.filter((e) => e.askedAt).length, slots: v.doc.slots.length, missing: v.misses.reduce((s, m) => s + m.missing, 0), faults: v.faults.length, approved: !!v.approved, same: v.same, sent: !!v.approved?.sentAt, appeals: v.entries.filter((e) => e.answer && e.answer.number === n && !e.answer.ok && !e.answer.reply).length, accepted: v.entries.filter((e) => e.answer?.number === n && e.answer?.ok).length }; });
}

/** A new season for every league. With `copy` the requests of an earlier season come along, with the places each one had. */
export function addSeason(ws: Ws, { copy, ...given }: z.infer<typeof NewSeason>): SeasonView {
  return db().transaction(() => {
    assertRoom(ws.id, "seasons"); const old = copy ? readSeason(ws, copy) : null;
    const doc: SeasonDoc = { ...given, slots: [], shut: [], moves: [] }, row = ws.data.insert<SeasonRow>("season", { name: doc.name, starts: doc.from, doc });
    for (const l of readLeagues(ws)) {
      const e = old?.entries.find((x) => x.league === l.id), wants = e?.wants.map((w): Want => ({ ...w, id: newId(), last: old!.doc.slots.filter((s) => s.want === w.id).map(({ field, day, from }) => ({ field, day, from })) })) ?? [];
      ws.data.insert("entry", { season_id: row.id, league_id: l.id, wants });
    }
    ws.record("season.added", doc.name); return readSeason(ws, row.id);
  })();
}
export function removeSeason(ws: Ws, id: string) { ws.record("season.removed", ws.data.remove<SeasonRow>("season", id, WHAT).name); }

export function openSeason(ws: Ws, id: string, base: number): SeasonView {
  const v = readSeason(ws, id); if (v.version !== base) throw new Oops(409, "Somebody else changed this season a moment ago. Here is the newest version. Please look, then make your change again.", "changed"); return v;
}
type Writer = Pick<Ws, "id" | "data" | "record"> & { userName: string };
export function storeSeason(ws: Writer, v: Pick<SeasonView, "id" | "version" | "doc">, doc: SeasonDoc, label: string) {
  ws.data.update("season", v.id, { name: doc.name, starts: doc.from, version: v.version + 1, doc });
  ws.data.insert("season_step", { season_id: v.id, version: v.version + 1, label, by_name: ws.userName, doc: v.doc });
  // Undo goes back 20 steps. Older ones keep their label only.
  db().prepare("update season_step set doc = null where season_id = ? and workspace_id = ? and version <= ?").run(v.id, ws.id, v.version - 19);
  ws.record("season.changed", `${doc.name}: ${label}`);
}
const nextId = (slots: Slot[]) => `s${Math.max(0, ...slots.map((s) => Number(s.id.slice(1)) || 0)) + 1}`;

export function changeSeason(ws: Ws, id: string, base: number, c: SeasonChange): SeasonView {
  return db().transaction(() => {
    const v = openSeason(ws, id, base), old = v.doc, t = townOf(old, v.fields, v.leagues, v.entries), name = (l: string) => v.leagues.find((x) => x.id === l)?.name ?? "A league";
    const field = (f: string) => { const x = v.fields.find((y) => y.id === f); if (!x) throw new Oops(404, "That field does not exist any more."); return x; };
    const slot = (s: string) => { const x = old.slots.find((y) => y.id === s); if (!x) throw new Oops(404, "That time is not in the plan any more."); return x; };
    const want = (w: string) => { const x = t.wants.find((y) => y.id === w); if (!x) throw new Oops(404, "That request does not exist any more."); return x; };
    /** Puts a request at a place among the others. A clash is allowed, and shows up at once. */
    const lay = (w: Want, at: { field: string; day: number; from: number }, others: Slot[], sid: string): Slot => {
      const f = field(at.field), b = new Board(v.fields), parts = wide(f, w), to = at.from + w.minutes; if (to > 1440) throw new Oops(400, "That would end after midnight."); for (const s of others) b.add(s);
      return { id: sid, want: w.id, league: w.league, field: f.id, day: at.day, from: at.from, to, part: Math.max(0, b.part(f, at.day, at.from, to, parts)), parts, locked: true };
    };
    const at = (s: { field: string; day: number; from: number }) => `${DAYS[s.day]} ${clock(s.from)}, ${field(s.field).name}`;
    let doc = old, label = "";
    switch (c.do) {
      case "info": { const { do: _, ...info } = c; doc = { ...old, ...info }; label = "Changed the dates"; if (info.from === old.from && info.to === old.to) label = "Changed the details"; break; }
      case "policy": doc = { ...old, policy: c.policy, preset: c.preset }; label = "Changed the policy"; break;
      case "make": case "fill": {
        if (!t.wants.length) throw new Oops(409, "No league has sent a request yet. Enter one, or send the leagues their links."); if (!t.fields.length) throw new Oops(409, "Add your fields first.");
        const fixed = c.do === "fill" ? old.slots : old.slots.filter((s) => s.locked), p = makePlan(t, fixed); if (c.do === "fill" && p.slots.length === old.slots.length) throw new Oops(409, "There is no room for more. Each request that is not met shows its reason.");
        doc = { ...old, slots: p.slots }; label = c.do === "fill" ? `Filled ${p.slots.length - old.slots.length} more ${p.slots.length - old.slots.length === 1 ? "time" : "times"}` : fixed.length ? `Made the plan around ${fixed.length} locked` : "Made the plan"; break;
      }
      case "clear": doc = { ...old, slots: old.slots.filter((s) => s.locked) }; label = "Cleared all but the locked times"; break;
      case "move": { const s = slot(c.slot), n = lay(want(s.want), c, old.slots.filter((x) => x.id !== s.id), s.id); doc = { ...old, slots: old.slots.map((x) => (x.id === s.id ? n : x)) }; label = `${name(s.league)}: ${at(s)} to ${at(n)}`; break; }
      case "add": { const w = want(c.want), n = lay(w, c, old.slots, nextId(old.slots)); doc = { ...old, slots: [...old.slots, n] }; label = `${name(w.league)}: added ${at(n)}`; break; }
      case "swap": { const a = slot(c.a), b = slot(c.b), rest = old.slots.filter((x) => x !== a && x !== b), x = lay(want(a.want), b, rest, a.id), y = lay(want(b.want), a, [...rest, x], b.id); if (a === b) throw new Oops(400, "Pick two different times to swap."); doc = { ...old, slots: [...rest, x, y] }; label = `${name(a.league)} and ${name(b.league)} swapped ${at(a)} and ${at(b)}`; break; }
      case "lock": { const s = slot(c.slot); doc = { ...old, slots: old.slots.map((x) => (x === s ? { ...x, locked: c.on } : x)) }; label = `${c.on ? "Locked" : "Unlocked"} ${name(s.league)}, ${at(s)}`; break; }
      case "remove": { const s = slot(c.slot); doc = { ...old, slots: old.slots.filter((x) => x !== s) }; label = `${name(s.league)}: removed ${at(s)}`; break; }
      case "shut": {
        c.fields.forEach(field); if (c.to < old.from || c.from > old.to) throw new Oops(400, "Those days are outside the season."); if (old.shut.length >= 200) throw new Oops(400, "200 closures is the most one season can hold.");
        doc = { ...old, shut: [...old.shut, { id: newId(), fields: c.fields, from: c.from, to: c.to, why: c.why, by: ws.userName, at: new Date().toISOString() }] }; label = `Closed ${c.fields.length === 1 ? field(c.fields[0]).name : `${c.fields.length} fields`}, ${dateText(c.from, false)}${c.to > c.from ? ` to ${dateText(c.to, false)}` : ""}: ${c.why}`; break;
      }
      case "open": {
        const x = old.shut.find((s) => s.id === c.shut); if (!x) throw new Oops(404, "That closure is gone already."); const rest = old.shut.filter((s) => s !== x);
        doc = { ...old, shut: rest, moves: old.moves.filter((m) => { const s = old.slots.find((y) => y.id === m.slot), f = s && v.fields.find((y) => y.id === s.field); return !f || !!offOn(f, m.date, rest) || !x.fields.includes(f.id) || m.date < x.from || m.date > x.to; }) }; label = `Opened again: ${x.why}, ${dateText(x.from, false)}`; break;
      }
      case "makeup": {
        const s = slot(c.slot), w = want(s.want), moves = old.moves.filter((m) => !(m.slot === s.id && m.date === c.date)); if (weekday(c.date) !== s.day || c.date < old.from || c.date > old.to) throw new Oops(400, "That time is not on that day.");
        if (!c.to) { doc = { ...old, moves }; label = `${name(s.league)}: no new place for ${dateText(c.date, false)}`; break; }
        const f = field(c.to.field), end = c.to.from + s.to - s.from, h = f.hours[weekday(c.to.date)], parts = wide(f, w);
        if (c.to.date < old.from || c.to.date > old.to) throw new Oops(400, "That day is outside the season.");
        if (!takes(f, w) || !h || c.to.from < h.from || end > h.to || (!f.lights && end > old.dark) || offOn(f, c.to.date, old.shut)) throw new Oops(409, `${f.name} can't be used at that time.`);
        const here = days(old.slots, v.fields, old, old.shut, moves).filter((d) => !d.off && d.id !== `${s.id}_${c.date}` && d.date === c.to!.date && d.field === f.id && d.from < end && c.to!.from < d.to); let part = -1;
        for (let p = 0; p + parts <= f.parts && part < 0; p++) if (!here.some((b) => b.part < p + parts && p < b.part + b.parts)) part = p;
        if (part < 0) throw new Oops(409, `${f.name} is taken at that time.`);
        doc = { ...old, moves: [...moves, { slot: s.id, date: c.date, to: { ...c.to, part, parts } }] }; label = `${name(s.league)}: ${dateText(c.date, false)} moves to ${dateText(c.to.date, false)} ${clock(c.to.from)}, ${f.name}`; break;
      }
      case "makeups": {
        const x = old.shut.find((s) => s.id === c.shut); if (!x) throw new Oops(404, "That closure is gone."); const moves = [...old.moves], season = { from: old.from, to: old.to, dark: old.dark }; let n = 0, left = 0;
        for (const d of days(old.slots, v.fields, old, old.shut, moves)) { if (!d.off || !x.fields.includes(d.field) || d.date < x.from || d.date > x.to) continue; const to = freeFor(d, want(d.want), days(old.slots, v.fields, old, old.shut, moves), v.fields, season, old.shut, plus(x.from, 0), 1)[0]; if (!to) { left++; continue; } const first = d.id.slice(d.id.lastIndexOf("_") + 1), i = moves.findIndex((m) => m.slot === d.slot && m.date === first); if (i >= 0) moves.splice(i, 1); moves.push({ slot: d.slot, date: first, to }); n++; }
        if (!n) throw new Oops(409, "There is no free place within three weeks for any of them."); doc = { ...old, moves }; label = `Found new places for ${n}${left ? `, none for ${left}` : ""}`; break;
      }
    }
    if (JSON.stringify(doc) === JSON.stringify(old)) return v;
    storeSeason(ws, v, doc, label); return readSeason(ws, id);
  })();
}
export function undoSeason(ws: Ws, id: string, base: number): SeasonView {
  return db().transaction(() => {
    const v = openSeason(ws, id, base), step = ws.data.list<StepRow>("season_step", { where: { season_id: id }, order: "version", desc: true }).find((s) => !s.undone && s.doc); if (!step) throw new Oops(409, "There is nothing to undo.");
    const doc = JSON.parse(step.doc!) as SeasonDoc; ws.data.update("season", id, { name: doc.name, starts: doc.from, version: v.version + 1, doc }); ws.data.update("season_step", step.id, { undone: 1 }); ws.record("season.undone", `${doc.name}: ${step.label}`); return readSeason(ws, id);
  })();
}
/** A named person takes the plan as it is. With a broken rule it needs a written reason, which stays. */
export function approveSeason(ws: Ws, id: string, base: number, reason: string): SeasonView {
  return db().transaction(() => {
    const v = openSeason(ws, id, base); if (!v.doc.slots.length) throw new Oops(409, "The plan is empty. Make it first."); if (v.approved && v.same) throw new Oops(409, "This plan is approved already.");
    if (v.faults.length && reason.length < 5) throw new Oops(400, `This plan breaks ${v.faults.length === 1 ? "a rule" : `${v.faults.length} rules`}. Fix that, or write down why you accept it.`, "reason");
    const state: Frozen = { doc: v.doc, town: townOf(v.doc, v.fields, v.leagues, v.entries), slots: v.doc.slots, shares: v.shares, misses: v.misses };
    ws.data.insert("approval", { season_id: id, number: (v.approved?.number ?? 0) + 1, by_name: ws.userName, reason, faults: v.faults.map((f) => f.text), state }); ws.record("season.approved", v.doc.name); return readSeason(ws, id);
  })();
}
const daysTo = (date: string) => Math.max(14, Math.ceil((Date.parse(date) - Date.now()) / 86400000) + 30);
export const linkFor = (ws: Ws, entry: string, seasonEnd: string) => makeShare(ws, "entry", entry, { days: Math.min(400, daysTo(seasonEnd)) }).url;
/** Asks every league that has not answered for its request. */
export async function inviteLeagues(ws: Ws, id: string): Promise<{ view: SeasonView; sent: number; without: number }> {
  const v = readSeason(ws, id), { contact } = readDepartment(ws), wait = v.entries.filter((e) => !e.askedAt), mail = ws.sample ? [] : wait.filter((e) => v.leagues.find((l) => l.id === e.league)!.email);
  if (!wait.length) throw new Oops(409, "Every league has sent its request.");
  for (const e of mail) { const l = v.leagues.find((x) => x.id === e.league)!; await sendMail({ to: l.email, subject: `${ws.name}: which fields do you need for ${v.doc.name}?`, text: `Hello ${l.contact || l.name},\n\nPlease tell us which fields ${l.name} needs for ${v.doc.name}, ${dateText(v.doc.from)} to ${dateText(v.doc.to)}. You don't need an account:\n${linkFor(ws, e.id, v.doc.to)}\n\nPlease answer by ${dateText(v.doc.due)}. Asking early or late in that time makes no difference to what you get.\n\n${ws.name}${contact ? `\n${contact}` : ""}\n` }); }
  if (mail.length) ws.record("season.invited", `${v.doc.name}: ${mail.length}`); return { view: readSeason(ws, id), sent: mail.length, without: wait.length - mail.length };
}
/** Sends each league its answer. The page behind the link always shows the newest one that was sent. */
export async function sendLetters(ws: Ws, id: string, base: number): Promise<{ view: SeasonView; sent: number; without: number }> {
  const v = openSeason(ws, id, base), { contact, appealDays } = readDepartment(ws); if (!v.approved) throw new Oops(409, "Approve the plan first."); if (!v.same) throw new Oops(409, "The plan has changed since it was approved. Approve it again, then send it."); if (v.approved.sentAt) throw new Oops(409, "These letters were sent already.");
  const appeal_by = plus(today(ws), appealDays); ws.data.update("approval", v.approved.id, { sent_at: new Date().toISOString(), appeal_by }); let sent = 0, without = 0;
  for (const e of v.entries.filter((x) => x.askedAt)) {
    const l = v.leagues.find((x) => x.id === e.league)!, s = v.shares.find((x) => x.league === l.id)!, url = linkFor(ws, e.id, v.doc.to); if (!l.email || ws.sample) { without++; continue; } sent++;
    await sendMail({ to: l.email, subject: `${ws.name}: your fields for ${v.doc.name}`, text: `Hello ${l.contact || l.name},\n\n${l.name} asked for ${num(s.asked)} field hours a week and gets ${num(s.given)}. Your days, fields and the reasons are here:\n${url}\n\nPlease accept them there, or appeal by ${dateText(appeal_by)}.\n\n${ws.name}${contact ? `\n${contact}` : ""}\n` });
  }
  ws.record("season.sent", `${v.doc.name}: ${sent}`); return { view: readSeason(ws, id), sent, without };
}
/** Tells the league that its appeal has an answer. False when there is no address to write to. */
export async function mailReply(ws: Ws, e: Entry): Promise<boolean> {
  const l = readLeagues(ws).find((x) => x.id === e.league), s = ws.data.get<EntryRow>("entry", e.id).season_id, doc = JSON.parse(ws.data.get<SeasonRow>("season", s).doc) as SeasonDoc; if (!l?.email || ws.sample || !e.answer) return false;
  await sendMail({ to: l.email, subject: `${ws.name}: the answer to your appeal`, text: `Hello ${e.answer.by},\n\n${e.answer.reply}\n\n${e.answer.replyBy}, ${ws.name}\n\nYour fields for ${doc.name}:\n${linkFor(ws, e.id, doc.to)}\n` }); return true;
}
/** Writes to every league a closure hits: which dates are lost, and which have a new place. */
export async function tellLeagues(ws: Ws, id: string, shutId: string): Promise<{ view: SeasonView; sent: number; without: number }> {
  const v = readSeason(ws, id), x = v.doc.shut.find((s) => s.id === shutId), { contact } = readDepartment(ws); if (!x) throw new Oops(404, "That closure is gone.");
  const slot = new Map(v.doc.slots.map((s) => [s.id, s])), name = (f: string) => v.fields.find((y) => y.id === f)?.name ?? "", hit = days(v.doc.slots, v.fields, v.doc, v.doc.shut, v.doc.moves).flatMap((d) => { const first = d.id.slice(d.id.lastIndexOf("_") + 1), s = slot.get(d.slot)!; return x.fields.includes(d.moved ? s.field : d.field) && (d.moved ? first : d.date) >= x.from && (d.moved ? first : d.date) <= x.to ? [{ d, first, s }] : []; });
  const leagues = [...new Set(hit.map((h) => h.d.league))]; if (!leagues.length) throw new Oops(409, "No league was due there."); let sent = 0, without = 0;
  for (const l of leagues) {
    const league = v.leagues.find((y) => y.id === l)!, e = v.entries.find((y) => y.league === l)!; if (!league.email || ws.sample) { without++; continue; } sent++;
    const lines = hit.filter((h) => h.d.league === l).map(({ d, first, s }) => `- ${dateText(first, false)}, ${clock(s.from)}, ${name(s.field)}: ${d.moved && !d.off ? `moved to ${dateText(d.date, false)}, ${clock(d.from)}, ${name(d.field)}` : "off, with no new place yet"}`);
    await sendMail({ to: league.email, subject: `${ws.name}: ${x.why}, ${dateText(x.from, false)}`, text: `Hello ${league.contact || league.name},\n\n${x.why}. This changes your times:\n${lines.join("\n")}\n\nAll your dates are here:\n${linkFor(ws, e.id, v.doc.to)}\n\n${ws.name}${contact ? `\n${contact}` : ""}\n` });
  }
  ws.record("season.told", `${v.doc.name}: ${x.why}, ${sent}`); return { view: v, sent, without };
}
/** The groups a league can be put in: those of the newest rules, or a plain start. */
export const groupsOf = (ws: Data) => { const [s] = ws.data.list<SeasonRow>("season", { order: "starts", desc: true, limit: 1 }); return s ? (JSON.parse(s.doc) as SeasonDoc).policy.groups : PRESETS.at(-1)!.policy.groups; };
