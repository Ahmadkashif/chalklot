import { db } from "../server/db.ts";
import { record } from "../server/audit.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";
import { PRESETS } from "../engine/presets.ts";
import { plus, weekday } from "../engine/calendar.ts";
import { answerLetter, changeGames, replyTo, saveAsk } from "./entries.ts";
import { addSeason, approveSeason, changeSeason, lastApproval, readSeason, sendLetters } from "./seasons.ts";
import { type FieldFacts, FieldShape, GamesChange, LeagueShape, type SeasonChange, type WantFacts, WantShape } from "./shapes.ts";
import { addFields, addLeagues, saveDepartment, type Ws } from "./town.ts";

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Keep every name made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const as = (userName: string) => ({ id, data, userName, sample: true, name: "Maple Fork Parks", record: (action: string, subject?: string | null) => record({ workspaceId: id, userId: null, userName }, action, subject) }) as unknown as Ws, ws = as("Dana Whitfield"), day = today({ id }), monday = plus(day, -((weekday(day) + 6) % 7));
  db().prepare("update organization set name = ? where id = ?").run(ws.name, id);
  const call = (d: string) => { const m = Number(d.slice(5, 7)); return `${m < 3 || m === 12 ? "Winter" : m < 6 ? "Spring" : m < 9 ? "Summer" : "Fall"} ${m === 12 ? Number(d.slice(0, 4)) + 1 : d.slice(0, 4)}`; }, dark = (d: string) => /* A town in the south, where evenings stay light longer. */ [1080, 1095, 1170, 1185, 1200, 1215, 1215, 1200, 1170, 1125, 1065, 1065][Number(d.slice(5, 7)) - 1];
  saveDepartment(ws, { contact: "Dana Whitfield, 555-0142, fields@example.com", appealDays: 7 });
  const week = (a: number, b: number, c = 480, d = 1200) => [{ from: c, to: d }, ...Array.from({ length: 5 }, () => ({ from: a, to: b })), { from: c, to: d }];
  const field = (name: string, sports: string[], more: Partial<FieldFacts> = {}) => FieldShape.parse({ name, sports, size: 3, lights: true, hours: week(960, 1290, 480, 1260), parts: 2, most: null, closed: [], ...more });
  const spring = plus(monday, -28), rest = { from: plus(monday, 13), to: plus(monday, 19), why: "New grass seed" };
  const fields = addFields(ws, [
    field("Harlan Park 1", ["Soccer", "Lacrosse"], { most: 34 }), field("Harlan Park 2", ["Soccer", "Lacrosse"], { most: 34 }), field("Harlan Park 3", ["Soccer"], { size: 2, lights: false, closed: [rest] }), field("Creekside East", ["Soccer", "Flag football"], { lights: false, most: 28 }), field("Creekside West", ["Soccer", "Flag football"], { size: 2, lights: false }),
    field("Legion Diamond", ["Baseball"], { parts: 1 }), field("Miller Diamond 1", ["Baseball", "Softball"], { size: 2, parts: 1 }), field("Miller Diamond 2", ["Baseball", "Softball"], { size: 2, parts: 1, lights: false }), field("Tully School field", ["Soccer", "Flag football", "Lacrosse"], { size: 2, lights: false, hours: week(1020, 1200, 540, 1080).map((h, i) => (i === 0 ? null : h)) }),
  ]), f = (n: string) => fields.find((x) => x.name === n)!.id;
  const people: [string, string, string, number, number][] = [["Parks after-school program", "Joel Amari", "city", 160, 160], ["Maple Fork Youth Soccer", "Priya Raman", "youth", 720, 610], ["Riverbend Soccer Club", "Tom Okafor", "youth", 410, 190], ["Maple Fork Little Diamonds", "Rosa Delgado", "youth", 380, 350], ["Fork Valley Softball", "Kim Tran", "youth", 170, 150], ["Tri-County Lacrosse", "Ben Hollis", "youth", 210, 95], ["Saturday Flag League", "Marcus Bell", "adult", 140, 120], ["Over-35 Soccer", "Elena Petrov", "adult", 120, 104], ["Northside Baseball Men", "Sam Whitlock", "adult", 90, 71], ["Peak Speed Academy", "Dee Lawson", "other", 60, 22]];
  const leagues = addLeagues(ws, people.map(([name, contact, group, players, residents]) => LeagueShape.parse({ name, contact, email: `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`, group, players, residents })));
  const w = (name: string, sport: string, more: Partial<WantFacts>): WantFacts => WantShape.parse({ name, kind: "practice", sport, size: 2, minutes: 90, teams: 6, each: 1, days: [1, 2, 3, 4, 5], from: 960, to: 1260, fields: [], ...more }), games = (name: string, sport: string, n: number, more: Partial<WantFacts> = {}) => w(name, sport, { kind: "game", teams: n * 2, each: n, minutes: 90, days: [6], from: 480, to: 1140, ...more });
  const asks: Record<string, { wants: WantFacts[]; note?: string }> = {
    "Parks after-school program": { wants: [w("After-school games", "Soccer", { size: 1, teams: 2, each: 2, minutes: 90, from: 960, to: 1080, fields: [f("Tully School field")] })] },
    "Maple Fork Youth Soccer": { wants: [w("U8 to U10 practice", "Soccer", { size: 1, teams: 16, minutes: 60, from: 960, to: 1200 }), w("U12 to U14 practice", "Soccer", { teams: 12, each: 2 }), games("Saturday games", "Soccer", 9, { fields: [f("Harlan Park 1"), f("Harlan Park 2")] })], note: "Our U8 parents would like to be done by 7." },
    "Riverbend Soccer Club": { wants: [w("Team practice", "Soccer", { teams: 14, each: 2, size: 3, fields: [f("Harlan Park 1")] }), games("Home games", "Soccer", 6, { days: [6, 0], size: 3 })] },
    "Maple Fork Little Diamonds": { wants: [w("Minors and majors practice", "Baseball", { teams: 12, each: 1, minutes: 90, size: 2 }), games("Weekend games", "Baseball", 6, { minutes: 120, days: [6, 0], to: 1200, fields: [f("Legion Diamond")] })] },
    "Fork Valley Softball": { wants: [w("Practice", "Softball", { teams: 7 }), games("Weekend games", "Softball", 4, { minutes: 105, days: [6, 0], to: 1200 })] },
    "Tri-County Lacrosse": { wants: [w("Practice", "Lacrosse", { teams: 6, each: 2, size: 3, from: 1020 }), games("Sunday games", "Lacrosse", 3, { days: [0], size: 3 })] },
    "Saturday Flag League": { wants: [games("League games", "Flag football", 6, { minutes: 60, days: [6, 0], to: 1200 })] },
    "Over-35 Soccer": { wants: [games("Weeknight games", "Soccer", 4, { size: 3, days: [1, 2, 3, 4], from: 1080, to: 1290 })] },
    "Northside Baseball Men": { wants: [games("Evening games", "Baseball", 3, { size: 3, minutes: 150, days: [2, 4, 0], from: 1020, to: 1290, fields: [f("Legion Diamond")] })] },
    "Peak Speed Academy": { wants: [w("Speed training", "Soccer", { teams: 4, each: 2, minutes: 60, fields: [f("Harlan Park 2")] })] },
  };
  const policy = { ...PRESETS.find((p) => p.id === "own")!.policy, cap: 0.4 }, league = (n: string) => leagues.find((l) => l.name === n)!, run = (sid: string, c: SeasonChange) => changeSeason(ws, sid, readSeason(ws, sid).version, c);
  const start = (from: string, to: string, due: string, copy: string | null = null) => addSeason(ws, { name: call(plus(from, 35)), from, to, dark: dark(from), due, preset: "own", policy, copy }).id, entry = (sid: string, name: string) => readSeason(ws, sid).entries.find((e) => e.league === league(name).id)!;
  const send = async (sid: string, from: string, letters = 10) => { const a = lastApproval(ws, sid)!; await sendLetters(ws, sid, readSeason(ws, sid).version); data.update("approval", a.id, { created_at: `${plus(from, -letters)}T15:20:00.000Z`, sent_at: `${plus(from, -letters)}T16:05:00.000Z`, appeal_by: plus(from, 7 - letters) }); };

  // The season that is on now: approved, sent, answered, with games, and a wet day behind it.
  const now = start(spring, plus(spring, 69), plus(spring, -28));
  for (const [name, a] of Object.entries(asks)) saveAsk(ws, entry(now, name).id, a.wants, a.note ?? "", league(name).contact);
  run(now, { do: "make" }); const v = readSeason(ws, now); approveSeason(ws, now, v.version, ""); await send(now, spring);
  for (const name of Object.keys(asks)) { const who = as(league(name).contact); if (name === "Riverbend Soccer Club") answerLetter(who, entry(now, name).id, false, "We have 410 players and gave up two evenings to the others. Two of our teams have only one practice a week now. Can we get one more evening on Harlan Park?"); else if (name === "Tri-County Lacrosse") { answerLetter(who, entry(now, name).id, false, "Sunday games on Harlan Park 2 clash with our church league families. Is Saturday possible?"); replyTo(ws, entry(now, name).id, "Saturday is full on every field that takes lacrosse. If a Saturday time comes back, you are first to hear. Your Sunday times stay as they are."); } else if (name !== "Peak Speed Academy") answerLetter(who, entry(now, name).id, true, ""); }
  const wet = plus(monday, -9 + 0), again = plus(monday, 5), rain = (day: string, why: string, names: string[]) => run(now, { do: "shut", fields: names.map(f), from: day, to: day, why });
  rain(wet, "Rain, standing water", ["Creekside East", "Creekside West", "Miller Diamond 2"]); run(now, { do: "makeups", shut: readSeason(ws, now).doc.shut[0].id }); rain(again, "Track meet next door", ["Harlan Park 2"]);
  const names = ["Otters", "Comets", "Herons", "Badgers", "Foxes", "Rockets", "Wolves", "Hornets", "Falcons", "Bison"], coach = ["Ana Ruiz", "Bo Lindqvist", "Carl Meyer", "Dina Shah", "Ed Novak", "Fay Osei", "Gus Romero", "Hana Kim"];
  const teams = (divisions: [string, number][]) => divisions.flatMap(([division, n], d) => Array.from({ length: n }, (_, i) => ({ id: `${division}-${i + 1}`, name: `${division} ${names[i]}`, division, coach: coach[(i + d * 3) % coach.length] })));
  const build = (name: string, divisions: [string, number][], each: number, refs: string[], need: number) => { const e = entry(now, name).id; for (const c of [{ do: "draw", teams: teams(divisions), each }, { do: "refs", refs: refs.map((r, i) => ({ id: `r${i + 1}`, name: r })), need }]) changeGames(ws, e, GamesChange.parse(c)); };
  build("Maple Fork Youth Soccer", [["U10", 8], ["U12", 6]], 7, ["Ivo Marsh", "Jill Tate", "Ken Abara", "Lena Fischer", "Mo Haddad", "Nell Byrne", "Omar Diaz", "Pia Sorensen"], 2); build("Maple Fork Little Diamonds", [["Minors", 6], ["Majors", 6]], 6, ["Quinn Avery", "Ray Costa", "Sue Lang", "Ted Park"], 1); build("Saturday Flag League", [["Open", 8]], 7, ["Uma Reyes", "Vic Stone", "Wes Hart"], 1);

  // The next season: requests are coming in, and there is a first draft of the plan.
  const next = plus(spring, 112), later = start(next, plus(next, 69), plus(day, 18), now);
  for (const name of Object.keys(asks).slice(0, 7)) { const e = entry(later, name), more = name === "Fork Valley Softball" ? 2 : 0; saveAsk(ws, e.id, e.wants.map((x) => ({ ...x, teams: x.teams + (x.kind === "practice" ? more : 0) })), "", league(name).contact); }
  run(later, { do: "make" });
}
