import { afterEach, expect, test, vi } from "vitest";
import { leagueView } from "@/product/entries";
import { counters } from "@/product/limits";
import { listSeasons } from "@/product/seasons";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { Browser, signUp } from "./helpers";
import { act, change, linkOf, look, town, wantOf } from "./make";

afterEach(() => { vi.useRealTimers(); });
const next = (day: string, n: number) => new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15"]])("%s: requests close and letters are dated by the day there", async (zone, moment, day) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(moment) });
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone });
  const t = await town(p, { season: { due: day } }), { path } = await linkOf(p, t.a), send = async () => (await new Browser().post(path, { ask: "request", by: "Ana", wants: [wantOf()] })).status;
  const view = () => leagueView({ data: scoped(p.ws) } as never, t.a);
  expect([view().today, view().open, await send()]).toEqual([day, true, 200]);
  const doc = JSON.parse((db().prepare("select doc from season where id = ?").get(t.view.id) as { doc: string }).doc);
  db().prepare("update season set doc = ? where id = ?").run(JSON.stringify({ ...doc, due: next(day, -1) }), t.view.id);
  expect([view().open, await send()]).toEqual([false, 409]);

  let v = await change(p, await look(p, t.view), { do: "make" }); v = (await act(p, v, { ask: "approve" })).view; v = (await act(p, v, { ask: "send" })).view;
  db().prepare("update approval set created_at = ? where workspace_id = ?").run(new Date(moment).toISOString(), p.ws); v = await look(p, t.view); // The database has its own clock.
  expect([v.approved.at, v.approved.sentAt, view().letter!.at, view().letter!.until]).toEqual([day, day, day, next(day, 7)]);
  const mail = db().prepare("select body from outbox where subject like '%your fields for%' order by rowid desc limit 1").get() as { body: string };
  expect(mail.body).toContain(`Jan ${Number(next(day, 7).slice(-2))}`);

  // A new zone, or a new number of days, doesn't move a deadline that leagues have in their letter.
  await p.ok("PUT", "/api/workspace/zone", { zone: day === "2027-01-15" ? "Pacific/Honolulu" : "Pacific/Auckland" }); await p.ok("PUT", "/api/department", { contact: "", appealDays: 20 });
  expect(view().letter!.until).toBe(next(day, 7)); expect(view().letter!.at).not.toBe(day);
});

test("a season counts until its last day is over there, and a new league joins it that evening", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T01:00:00Z") });
  const p = await signUp(), t = await town(p, { season: { from: "2026-12-01", to: "2027-01-14", due: "2026-11-01" } });
  await p.ok("POST", "/api/leagues", { leagues: [{ name: "Late League", contact: "", email: "", group: "youth", players: 10, residents: 10 }] });
  const ws = { data: scoped(p.ws) } as never;
  expect([counters.seasons(p.ws), listSeasons(ws)[0].leagues]).toEqual([1, t.view.entries.length + 1]);
  vi.setSystemTime(new Date("2027-01-15T06:00:00Z")); expect(counters.seasons(p.ws)).toBe(0);
});
