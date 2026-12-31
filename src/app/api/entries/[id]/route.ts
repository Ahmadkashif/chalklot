import { z } from "zod";
import { changeGames, getEntry, removeEntry, replyTo, saveAsk } from "@/product/entries";
import { mailReply } from "@/product/seasons";
import { Ask, GamesChange } from "@/product/shapes";
import { api } from "@/server/api";
const Do = z.discriminatedUnion("ask", [z.object({ ask: z.literal("request") }).extend(Ask.shape), z.object({ ask: z.literal("reply"), reply: z.string().trim().max(1000) }), z.object({ ask: z.literal("games"), change: GamesChange })]);
export const POST = api(async ({ ws, params, body }) => {
  getEntry(ws, params.id); const a = await body(Do);
  switch (a.ask) {
    case "request": return { entry: saveAsk(ws, params.id, a.wants, a.note, ws.userName) };
    case "reply": { const entry = replyTo(ws, params.id, a.reply); return { entry, sent: await mailReply(ws, entry) }; }
    case "games": return { entry: changeGames(ws, params.id, a.change) };
  }
});
export const DELETE = api(({ ws, params }) => removeEntry(ws, params.id));
