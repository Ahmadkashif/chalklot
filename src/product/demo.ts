// The park on the home page: one Monday, planned on the server by the same code as the product, once for each way to share.
import { type Field, type League, makePlan, type Policy, type Town, type Want } from "../engine/index.ts";

export type DemoSlot = { f: number; l: number; from: number; to: number; part: number; parts: number };
export type Demo = { fields: { name: string; lights: boolean }[]; leagues: string[]; dark: number; plans: { by: Policy["by"]; slots: DemoSlot[]; hours: { given: number; asked: number }[] }[] };
const FIELDS: [string, string[], boolean, number][] = [["Harlan 1", ["Soccer", "Lacrosse"], true, 2], ["Harlan 2", ["Soccer", "Lacrosse"], true, 2], ["Legion Diamond", ["Baseball", "Softball"], true, 1], ["Creek 1", ["Soccer", "Lacrosse"], false, 2], ["Creek 2", ["Soccer"], false, 2], ["Miller Diamond", ["Baseball", "Softball"], false, 1]];
const LEAGUES: [string, string, number, number, string, number, number][] = [["Maple Fork", "youth", 620, 560, "Soccer", 56, 90], ["Riverbend", "youth", 640, 170, "Soccer", 56, 90], ["Lacrosse", "youth", 210, 150, "Lacrosse", 24, 90], ["Baseball", "youth", 340, 310, "Baseball", 24, 90], ["Softball", "youth", 260, 130, "Softball", 20, 90], ["Over-35", "youth", 90, 80, "Soccer", 4, 90]];
let kept: Demo | null = null;
export function demo(): Demo {
  if (kept) return kept;
  const week = [null, ...Array.from({ length: 5 }, () => ({ from: 960, to: 1260 })), null], dark = 1170;
  const fields: Field[] = FIELDS.map(([name, sports, lights, parts], i) => ({ id: `f${i}`, name, sports, size: 3, lights, hours: week, parts, most: null, closed: [] }));
  const leagues: League[] = LEAGUES.map(([name, group, players, residents], i) => ({ id: `l${i}`, name, group, players, residents }));
  const wants: Want[] = LEAGUES.map(([, , , , sport, teams, minutes], i) => ({ id: `w${i}`, league: `l${i}`, name: "Practice", kind: "practice", sport, size: 2, minutes, teams, each: 1, days: [1, 2, 3, 4, 5], from: i === 5 ? 1140 : 960, to: 1260, fields: [], last: [] }));
  const plans = (["residents", "players", "equal"] as const).map((by) => {
    const t: Town = { fields, leagues, wants, season: { from: "2027-03-22", to: "2027-05-30", dark }, policy: { groups: [{ id: "youth", name: "All" }], by, cap: 0.5, tiers: null, inSeason: null, keep: false, gamesFirst: false } }, p = makePlan(t), at = (id: string) => Number(id.slice(1));
    return { by, slots: p.slots.filter((s) => s.day === 1).map((s) => ({ f: at(s.field), l: at(s.league), from: s.from, to: s.to, part: s.part, parts: s.parts })), hours: leagues.map((l) => { const s = p.shares.find((x) => x.league === l.id)!; return { given: s.given, asked: s.asked }; }) };
  });
  return (kept = { fields: fields.map(({ name, lights }) => ({ name, lights })), leagues: leagues.map((l) => l.name), dark, plans });
}
