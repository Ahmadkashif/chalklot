import { expect, test } from "vitest";
import { db } from "@/server/db";
import { Browser, join, lastMail, signUp } from "./helpers";
import { act, change, fieldOf, linkOf, look, plus, policy, seasonOf, sent, town, wantOf } from "./make";

type V = any;
test("the whole season: requests, plan, a change by hand, approval, letters, answers", async () => {
  const p = await signUp("Maple Fork"), { view, a, leagues, fields } = await town(p); let v: V = await change(p, view, { do: "make" });
  expect(v.doc.slots.length).toBe(10); expect([v.faults, v.misses]).toEqual([[], []]);
  // Two groups on one field at once: allowed by hand, and said at once.
  const [x, y] = v.doc.slots.filter((s: V) => s.to - s.from === 60); v = await change(p, v, { do: "move", slot: x.id, field: y.field, day: y.day, from: y.from });
  expect(v.faults.map((f: V) => f.kind)).toContain("clash"); expect(v.doc.slots.find((s: V) => s.id === x.id).locked).toBe(true);
  expect((await p.post(`/api/seasons/${v.id}`, { base: v.version, ask: "approve" })).status).toBe(400);
  v = (await act(p, v, { ask: "undo" })).view; expect(v.faults).toEqual([]);
  expect((await p.post(`/api/seasons/${v.id}`, { base: v.version, ask: "send" })).status).toBe(409);
  v = (await act(p, v, { ask: "approve" })).view; expect([v.approved.number, v.approved.by, v.same]).toEqual([1, p.email.split("@")[0], true]);
  const out = await act(p, v, { ask: "send" }); expect([out.sent, out.without]).toEqual([1, 1]); expect(lastMail("north@example.com")!.body).toContain("/s/");
  const { path } = await linkOf(p, a), guest = new Browser(); expect((await guest.post(path, { ask: "answer", ok: false, text: "no", by: "Ana Ruiz" })).status).toBe(400);
  const got = await guest.ok("POST", path, { ask: "answer", ok: false, text: "We need one more evening.", by: "Ana Ruiz" }); expect(got.view.entry.answer.ok).toBe(false);
  await p.ok("POST", `/api/entries/${a}`, { ask: "reply", reply: "Tuesday is yours from May." }); expect((await guest.post(path, { ask: "answer", ok: true, by: "Ana Ruiz" })).status).toBe(409);
  expect(leagues.length + fields.length).toBe(3);
});
test("a request sent by link stops at the deadline and once the plan is approved", async () => {
  const p = await signUp(), t = await town(p, { season: { due: plus(-2) } }), { path } = await linkOf(p, t.a), guest = new Browser(); expect((await guest.post(path, { ask: "request", by: "Ana", wants: [wantOf()] })).status).toBe(409);
  const q = await signUp(), s = await sent(q), link = await linkOf(q, s.a); expect((await guest.post(link.path, { ask: "request", by: "Ana", wants: [wantOf()] })).status).toBe(409);
  expect((await guest.post(link.path, { ask: "request", by: "", wants: [wantOf()] })).status).toBe(400);
});
test("a league can't write itself a history", async () => {
  const p = await signUp(), t = await town(p), { path } = await linkOf(p, t.a); const got = await new Browser().ok("POST", path, { ask: "request", by: "Ana", wants: [wantOf({ last: [{ field: t.fields[0].id, day: 2, from: 1020 }] })] }); expect(got.view.entry.wants[0].last).toEqual([]);
});
test("a changed request takes its old times out of the plan, and the approval no longer covers it", async () => {
  const p = await signUp(), t = await sent(p), e = (await look(p, t.view)).entries.find((x: V) => x.id === t.a); await p.ok("POST", `/api/entries/${t.a}`, { ask: "request", wants: [{ ...e.wants[0], minutes: 90 }, e.wants[1]] });
  const v = await look(p, t.view); expect(v.same).toBe(false); expect(v.doc.slots.filter((s: V) => s.want === e.wants[0].id)).toEqual([]); expect(v.doc.slots.filter((s: V) => s.want === e.wants[1].id)).toHaveLength(3); expect(v.steps[0].label).toContain("North Soccer changed its request, 4 times removed");
});
test("a rainy day: every hit is found, new places are free, and opening again puts everything back", async () => {
  const p = await signUp(), t = await sent(p, { fields: [fieldOf(), fieldOf({ name: "Harlan 2" })] }); let v: V = t.view; const s = v.doc.slots[0], first = Array.from({ length: 7 }, (_, i) => plus(27 + i)).find((d) => new Date(d).getUTCDay() === s.day)!;
  v = await change(p, v, { do: "shut", fields: [s.field], from: first, to: first, why: "Rain" }); const { free } = await p.ok("GET", `/api/seasons/${v.id}/free?slot=${s.id}&date=${first}`); expect(free.length).toBeGreaterThan(0);
  expect((await p.post(`/api/seasons/${v.id}`, { base: v.version, ask: "change", change: { do: "makeup", slot: s.id, date: first, to: { date: first, field: s.field, from: s.from } } })).status).toBe(409);
  v = await change(p, v, { do: "makeup", slot: s.id, date: first, to: { date: free[0].date, field: free[0].field, from: free[0].from } }); expect(v.doc.moves).toHaveLength(1); expect(v.same).toBe(true);
  v = await change(p, v, { do: "open", shut: v.doc.shut[0].id }); expect([v.doc.moves, v.doc.shut]).toEqual([[], []]);
});
test("a league builds its games in its own times, and rain moves only the lost ones", async () => {
  const p = await signUp(), t = await sent(p), { path } = await linkOf(p, t.a), guest = new Browser(), teams = Array.from({ length: 6 }, (_, i) => ({ id: `t${i}`, name: `Team ${i}`, division: "U10", coach: i < 2 ? "Bo Lee" : "" }));
  let g = (await guest.ok("POST", path, { ask: "games", change: { do: "draw", teams, each: 5 } })).view.entry.games; expect(g.games).toHaveLength(15); expect(g.games.every((x: V) => x.spot)).toBe(true);
  g = (await guest.ok("POST", path, { ask: "games", change: { do: "refs", refs: [{ id: "r1", name: "Cy Dahl" }, { id: "r2", name: "Di Fox" }], need: 1 } })).view.entry.games; expect(Object.keys(g.by)).toHaveLength(15);
  const day = g.games[0].spot.slice(-10); await change(p, await look(p, t.view), { do: "shut", fields: [t.fields[0].id], from: day, to: day, why: "Rain" });
  const now = (await guest.ok("POST", path, { ask: "games", change: { do: "again" } })).view.entry.games; for (const x of g.games) { const y = now.games.find((z: V) => z.id === x.id); if (x.spot.endsWith(day)) expect(y.spot).not.toBe(x.spot); else expect(y.spot).toBe(x.spot); }
  for (const as of ["pdf", "csv", "ics"]) expect((await p.get(`/api/entries/${t.a}/file?as=${as}`)).status).toBe(200); const ics = await (await p.get(`/api/entries/${t.a}/file?as=ics&team=t0`)).text(); expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(5);
  expect((await guest.post(path, { ask: "games", change: { do: "draw", teams: teams.slice(0, 1), each: 5 } })).status).toBe(400);
});
test("a new season brings the requests and last season's places, and nobody has asked yet", async () => {
  const p = await signUp(), t = await sent(p), { view } = await p.ok("POST", "/api/seasons", seasonOf({ name: "Next", from: plus(120), to: plus(190), due: plus(100), copy: t.view.id })); expect(view.entries.every((e: V) => !e.askedAt)).toBe(true); const w = view.entries.flatMap((e: V) => e.wants); expect(w).toHaveLength(3); expect(w.reduce((n: number, x: V) => n + x.last.length, 0)).toBe(10); expect(view.doc.slots).toEqual([]);
  const out = await act(p, view, { ask: "invite" }); expect([out.sent, out.without]).toEqual([1, 1]);
});
test("downloads are what they say, and a frozen plan stays as it was approved", async () => {
  const p = await signUp("Maple Fork"), t = await sent(p), base = `/api/seasons/${t.view.id}/file?as=`, approval = t.view.approved.id; for (const as of ["week", "letters"]) { const r = await p.get(base + as); expect(r.headers.get("content-type")).toContain("pdf"); expect((await r.text()).slice(0, 5)).toBe("%PDF-"); }
  const csv = async (q: string) => (await (await p.get(base + q)).text()).trim().split("\r\n"); expect(await csv("slots")).toHaveLength(11); const before = await csv(`slots&approval=${approval}`); await change(p, t.view, { do: "remove", slot: t.view.doc.slots[0].id }); expect(await csv("slots")).toHaveLength(10); expect(await csv(`slots&approval=${approval}`)).toEqual(before);
  expect((await csv(`slots&league=${t.leagues[1].id}`)).slice(1).every((l) => l.includes("South Soccer"))).toBe(true); const all = await csv("dates"); expect(all.length).toBeGreaterThan(90); expect((await (await p.get(`${base}calendar`)).text()).startsWith("BEGIN:VCALENDAR")).toBe(true); expect((await csv("shares"))).toHaveLength(3);
});
test("two people at once: the second one is told, and members can work too", async () => {
  const p = await signUp(), t = await town(p), m = await join(p), v = await change(m, t.view, { do: "make" }); const late = await p.post(`/api/seasons/${v.id}`, { base: t.view.version, ask: "change", change: { do: "clear" } }); expect([late.status, (await late.json()).code]).toEqual([409, "changed"]);
});
test("a field or league in a plan can't vanish, and names are not used twice", async () => {
  const p = await signUp(), t = await sent(p); expect((await p.call("DELETE", `/api/fields/${t.fields[0].id}`)).status).toBe(409); expect((await p.call("DELETE", `/api/leagues/${t.leagues[0].id}`)).status).toBe(409); expect((await p.post("/api/fields", { fields: [fieldOf({ name: "harlan 1" })] })).status).toBe(409);
  expect((await p.post("/api/leagues", { leagues: [{ name: "X", players: 5, residents: 6 }] })).status).toBe(400); expect((await p.post("/api/seasons", seasonOf({ to: plus(1) }))).status).toBe(400);
  const v = await change(p, t.view, { do: "policy", preset: "own", policy: { ...policy, cap: 0.05 } }); expect(v.faults.some((f: V) => f.kind === "limit")).toBe(true);
});
test("the sample town has everything on every screen", async () => {
  const b = new Browser(); await b.ok("POST", "/api/sample"); const { seasons } = await b.ok("GET", "/api/seasons"); expect(seasons).toHaveLength(2); const on = seasons.find((s: V) => s.approved), v: V = await look(b as never, on); expect([v.faults.length, v.same, v.doc.shut.length, v.doc.moves.length > 0, v.misses.length > 0, on.appeals]).toEqual([0, true, 2, true, true, 1]); expect(v.entries.filter((e: V) => e.games)).toHaveLength(3); expect(v.entries.filter((e: V) => e.games).every((e: V) => e.games.games.every((g: V) => g.spot))).toBe(true);
  expect(db().prepare("select count(*) n from outbox where to_address like '%example.com' and body like '%Winter%'").get()).toEqual({ n: 0 }); expect((await b.get(`/api/seasons/${v.id}/file?as=letters`)).status).toBe(200); expect((await b.get(`/api/seasons/${v.id}/file?as=week`)).status).toBe(200);
});
test("a rain email names the lost date and the new one, and an appeal's answer reaches the league", async () => {
  const p = await signUp(), t = await sent(p, { fields: [fieldOf(), fieldOf({ name: "Harlan 2" })] }); let v: V = t.view; const s = v.doc.slots.find((x: V) => x.league === t.leagues[0].id), first = Array.from({ length: 7 }, (_, i) => plus(27 + i)).find((d) => new Date(d).getUTCDay() === s.day)!;
  v = await change(p, v, { do: "shut", fields: [s.field], from: first, to: first, why: "Thunderstorm" }); await act(p, v, { ask: "tell", shut: v.doc.shut[0].id }); expect(lastMail("north@example.com")!.body).toContain("off, with no new place yet");
  v = await change(p, v, { do: "makeups", shut: v.doc.shut[0].id }); await act(p, v, { ask: "tell", shut: v.doc.shut[0].id }); expect(lastMail("north@example.com")!.body).toMatch(/moved to .*Harlan/);
  const { path } = await linkOf(p, t.a); await new Browser().ok("POST", path, { ask: "answer", ok: false, text: "We need one more evening.", by: "Ana Ruiz" }); await p.ok("POST", `/api/entries/${t.a}`, { ask: "reply", reply: "Tuesday is yours from May." }); expect(lastMail("north@example.com")!.body).toContain("Tuesday is yours from May.");
});
test("a plan that breaks the policy is approved only with a written reason, and the reason and the breach are kept", async () => {
  const p = await signUp("Maple Fork"), t = await sent(p), v = await change(p, t.view, { do: "policy", preset: "own", policy: { ...policy, cap: 0.05 } }); expect(v.faults.length).toBeGreaterThan(0);
  expect((await p.post(`/api/seasons/${v.id}`, { base: v.version, ask: "approve" })).status).toBe(400); expect((await p.post(`/api/seasons/${v.id}`, { base: v.version, ask: "approve", reason: "   " })).status).toBe(400);
  const ok = (await act(p, v, { ask: "approve", reason: "The school field is closed until May." })).view; expect(ok.approved.reason).toBe("The school field is closed until May.");
  const row = db().prepare("select by_name, faults from approval where season_id = ? order by number desc").get(v.id) as { by_name: string; faults: string }; expect(row.by_name).toBe(p.email.split("@")[0]); expect(row.faults).toContain("North Soccer has more hours than");
});
