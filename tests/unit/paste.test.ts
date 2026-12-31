import { expect, test } from "vitest";
import { readFieldList, readLeagueList } from "@/client/paste";
const groups = [{ id: "youth", name: "Youth leagues" }, { id: "adult", name: "Adult leagues" }], hours = Array.from({ length: 7 }, () => ({ from: 960, to: 1260 }));
test("leagues come from commas, tabs and rows with a heading", () => {
  const { leagues, unread } = readLeagueList("Name\tPlayers\nMaple Fork Soccer, 1,720, 610, soccer@example.com, Dana Reyes, Youth leagues\nOver-35\t90\t60\tadult", groups);
  expect(unread).toEqual([]);
  expect(leagues).toMatchObject([{ name: "Maple Fork Soccer", players: 1720, residents: 610, email: "soccer@example.com", contact: "Dana Reyes", group: "youth" }, { name: "Over-35", players: 90, residents: 60, group: "adult" }]);
});
test("a line that names no group goes where the director says", () => expect(readLeagueList("Riverbend, 100, 40\nOver-35, 90, 60, adult", groups, "youth").leagues.map((l) => l.group)).toEqual(["youth", "adult"]));
test("a line with more people from town than players is handed back", () => expect(readLeagueList("Riverbend, 100, 400", groups)).toEqual({ leagues: [], unread: ["Riverbend, 100, 400"] }));
test("fields come with sports, size and lights in any order", () => {
  const { fields, unread } = readFieldList("Field,Sports\nHarlan 1, soccer / lacrosse, full size, lights\nMiller Diamond\tNo\tbaseball and softball\tmedium", hours);
  expect(unread).toEqual([]);
  expect(fields).toMatchObject([{ name: "Harlan 1", sports: ["Soccer", "Lacrosse"], size: 3, lights: true }, { name: "Miller Diamond", sports: ["Baseball", "Softball"], size: 2, lights: false }]);
});
test("a field without a sport, or with a word we don't know, is handed back", () => expect(readFieldList("Harlan 1, full\nCreek 2, quidditch, soccer", hours).unread).toHaveLength(2));
