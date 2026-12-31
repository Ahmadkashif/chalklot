import type { Person } from "./helpers";
export const plus = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
export const week = (from = 960, to = 1260) => Array.from({ length: 7 }, () => ({ from, to }));
export const fieldOf = (more = {}) => ({ name: "Harlan 1", sports: ["Soccer"], size: 3, lights: true, hours: week(), parts: 1, most: null, closed: [], ...more });
export const wantOf = (more = {}) => ({ name: "Practice", kind: "practice", sport: "Soccer", size: 2, minutes: 60, teams: 4, each: 1, days: [1, 2, 3, 4, 5], from: 960, to: 1260, fields: [], ...more });
export const policy = { groups: [{ id: "youth", name: "Youth" }, { id: "adult", name: "Adult" }], by: "players", cap: null, tiers: null, inSeason: null, keep: true, gamesFirst: true };
export const seasonOf = (more = {}) => ({ name: "Spring", from: plus(20), to: plus(90), dark: 1170, due: plus(10), preset: "own", policy, ...more });
export const act = (p: Person, v: { id: string; version: number }, body: object) => p.ok("POST", `/api/seasons/${v.id}`, { base: v.version, ...body });
export const change = async (p: Person, v: { id: string; version: number }, c: object) => (await act(p, v, { ask: "change", change: c })).view;
export const look = async (p: Person, v: { id: string }) => (await p.ok("GET", `/api/seasons/${v.id}`)).view;
/** Two leagues, one field and their requests. */
export async function town(p: Person, more: { fields?: object[]; name?: string; south?: string; season?: object } = {}) {
  const { fields } = await p.ok("POST", "/api/fields", { fields: more.fields ?? [fieldOf()] }), { leagues } = await p.ok("POST", "/api/leagues", { leagues: [{ name: more.name ?? "North Soccer", contact: "Ana Ruiz", email: "north@example.com", group: "youth", players: 200, residents: 150 }, { name: more.south ?? "South Soccer", email: "", group: "adult", players: 100, residents: 100 }] });
  let { view } = await p.ok("POST", "/api/seasons", seasonOf(more.season)); const entry = (name: string) => view.entries.find((e: { league: string }) => e.league === leagues.find((l: { name: string; id: string }) => l.name === name).id);
  const a = entry(leagues[0].name), b = entry(leagues[1].name);
  await p.ok("POST", `/api/entries/${a.id}`, { ask: "request", wants: [wantOf(), wantOf({ name: "Games", kind: "game", each: 3, teams: 6, days: [6], minutes: 75 })] }); await p.ok("POST", `/api/entries/${b.id}`, { ask: "request", wants: [wantOf({ teams: 3 })] });
  view = await look(p, view); return { fields, leagues, view, a: a.id as string, b: b.id as string };
}
/** The same, approved and sent. */
export async function sent(p: Person, more = {}) { const t = await town(p, more); let v = await change(p, t.view, { do: "make" }); v = (await act(p, v, { ask: "approve" })).view; v = (await act(p, v, { ask: "send" })).view; return { ...t, view: v }; }
export const linkOf = async (p: Person, id: string) => { const { link } = await p.ok("POST", "/api/shares", { kind: "entry", id, do: "make" }); return { url: link.url as string, path: `/api/shared/${link.url.split("/s/")[1]}` }; };
