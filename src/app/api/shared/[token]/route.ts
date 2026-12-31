import { z } from "zod";
import { answerLetter, changeGames, leagueView, saveAsk } from "@/product/entries";
import { Ask, GamesChange } from "@/product/shapes";
import { visitor } from "@/server/api";
import { scoped } from "@/server/scoped";
const Do = z.discriminatedUnion("ask", [z.object({ ask: z.literal("request"), by: z.string().trim().min(1, "Please write your name.").max(60) }).extend(Ask.shape), z.object({ ask: z.literal("answer"), ok: z.boolean(), text: z.string().trim().max(1000).default(""), by: z.string().trim().min(1, "Please write your name.").max(60) }), z.object({ ask: z.literal("games"), change: GamesChange })]);
/** A league sends its request, answers its letter and builds its games. Its link opens this one season of this one league. */
export const POST = visitor<{ id: string }>("entry", async ({ visit, body }) => {
  const a = await body(Do), data = scoped(visit.workspaceId), name = leagueView({ data }, visit.row.id).league.name, by = "by" in a ? a.by : name, who = { id: visit.workspaceId, data, userName: by, record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => visit.record(by === name ? name : `${by}, ${name}`, action, subject, before, after) };
  switch (a.ask) { case "request": saveAsk(who, visit.row.id, a.wants, a.note, by, true); break; case "answer": answerLetter(who, visit.row.id, a.ok, a.text); break; case "games": changeGames(who, visit.row.id, a.change); }
  return { view: leagueView({ data }, visit.row.id) };
});
