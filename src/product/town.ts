import { randomUUID } from "node:crypto";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import type { Workspace } from "../server/workspace.ts";
import { today } from "../server/zone.ts";
import type { Field } from "../engine/index.ts";
import type { FieldFacts, LeagueFacts } from "./shapes.ts";
import type { Department, LeagueRow } from "./view.ts";

export type Ws = Workspace;
export type Data = Pick<Ws, "data">;
type Row = Record<string, string | number | null>;

export function readDepartment(ws: Data): Department { const [r] = ws.data.list<Row>("department"); return r ? { contact: String(r.contact), appealDays: Number(r.appeal_days) } : { contact: "", appealDays: 7 }; }
export function saveDepartment(ws: Ws, d: Department) {
  const [r] = ws.data.list<Row>("department"), old = readDepartment(ws), row = { contact: d.contact, appeal_days: d.appealDays };
  if (r) ws.data.update("department", String(r.id), row); else ws.data.insert("department", row);
  ws.record("department.changed", null, old, d);
}

const toField = (r: Row): Field => ({ id: String(r.id), name: String(r.name), ...JSON.parse(String(r.doc)) });
export const readFields = (ws: Data) => ws.data.list<Row>("field").map(toField).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
const fieldRow = ({ name, ...doc }: FieldFacts) => ({ name, doc: { ...doc, closed: [...doc.closed].sort((a, b) => a.from.localeCompare(b.from)) } });
const taken = (l: { id: string; name: string }[], name: string, id?: string) => l.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase());
export function addFields(ws: Ws, given: FieldFacts[]): Field[] {
  return db().transaction(() => given.map((f) => {
    if (taken(readFields(ws), f.name)) throw new Oops(409, `You already have a field called ${f.name}. Nothing was added.`);
    assertRoom(ws.id, "fields"); const row = ws.data.insert<Row>("field", fieldRow(f)); ws.record("field.added", f.name); return toField(row);
  }))();
}
export function changeField(ws: Ws, id: string, f: FieldFacts): Field {
  const old = toField(ws.data.get<Row>("field", id, "That field")); if (taken(readFields(ws), f.name, id)) throw new Oops(409, `You already have a field called ${f.name}.`);
  const now = toField(ws.data.update<Row>("field", id, fieldRow(f))); ws.record("field.changed", f.name, old, now); return now;
}
export function removeField(ws: Ws, id: string) {
  const f = ws.data.get<Row>("field", id, "That field"), used = ws.data.list<Row>("season").find((s) => (JSON.parse(String(s.doc)) as { slots: { field: string }[] }).slots.some((x) => x.field === id));
  if (used) throw new Oops(409, `${f.name} is in the plan of ${used.name}. Close it for the dates you need, or move its times first.`);
  ws.data.remove("field", id); ws.record("field.removed", String(f.name));
}

const toLeague = (r: Row): LeagueRow => ({ id: String(r.id), name: String(r.name), contact: String(r.contact), email: String(r.email), group: String(r.policy_group), players: Number(r.players), residents: Number(r.residents) });
export const readLeagues = (ws: Data) => ws.data.list<Row>("league").map(toLeague).sort((a, b) => a.name.localeCompare(b.name));
const leagueRow = ({ group, ...l }: LeagueFacts) => ({ ...l, policy_group: group });
/** A new league joins every season that is not over. */
export function addLeagues(ws: Ws, given: LeagueFacts[]): LeagueRow[] {
  return db().transaction(() => given.map((l) => {
    if (taken(readLeagues(ws), l.name)) throw new Oops(409, `You already have a league called ${l.name}. Nothing was added.`);
    if (ws.data.count("league") >= 300) throw new Oops(400, "300 leagues is the most this program can hold.");
    const row = ws.data.insert<Row>("league", leagueRow(l)), day = today(ws);
    for (const s of ws.data.list<Row>("season")) if ((JSON.parse(String(s.doc)) as { to: string }).to >= day) ws.data.insert("entry", { season_id: s.id, league_id: row.id });
    ws.record("league.added", l.name); return toLeague(row);
  }))();
}
export function changeLeague(ws: Ws, id: string, l: LeagueFacts): LeagueRow {
  const old = toLeague(ws.data.get<Row>("league", id, "That league")); if (taken(readLeagues(ws), l.name, id)) throw new Oops(409, `You already have a league called ${l.name}.`);
  const now = toLeague(ws.data.update<Row>("league", id, leagueRow(l))); ws.record("league.changed", l.name, old, now); return now;
}
export function removeLeague(ws: Ws, id: string) {
  const l = ws.data.get<Row>("league", id, "That league"), used = ws.data.list<Row>("season").find((s) => (JSON.parse(String(s.doc)) as { slots: { league: string }[] }).slots.some((x) => x.league === id));
  if (used) throw new Oops(409, `${l.name} has places in ${used.name}. Take the league out of that season first.`);
  ws.data.remove("league", id); ws.record("league.removed", String(l.name));
}
export const newId = () => randomUUID().slice(0, 8);
