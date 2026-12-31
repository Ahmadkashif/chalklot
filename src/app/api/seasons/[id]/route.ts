import { z } from "zod";
import { approveSeason, changeSeason, inviteLeagues, readSeason, removeSeason, sendLetters, tellLeagues, undoSeason } from "@/product/seasons";
import { SeasonChange } from "@/product/shapes";
import { api } from "@/server/api";
const Ask = z.object({ base: z.number().int().min(1) }).and(z.discriminatedUnion("ask", [z.object({ ask: z.literal("change"), change: SeasonChange }), z.object({ ask: z.literal("undo") }), z.object({ ask: z.literal("approve"), reason: z.string().trim().max(500).default("") }), z.object({ ask: z.literal("invite") }), z.object({ ask: z.literal("send") }), z.object({ ask: z.literal("tell"), shut: z.string().max(64) })]));
export const GET = api(({ ws, params }) => ({ view: readSeason(ws, params.id) }));
export const POST = api(async ({ ws, params, body }) => {
  ws.data.get("season", params.id, "That season"); const a = await body(Ask);
  switch (a.ask) {
    case "change": return { view: changeSeason(ws, params.id, a.base, a.change) };
    case "undo": return { view: undoSeason(ws, params.id, a.base) };
    case "approve": return { view: approveSeason(ws, params.id, a.base, a.reason) };
    case "invite": return inviteLeagues(ws, params.id);
    case "tell": return tellLeagues(ws, params.id, a.shut);
    case "send": return sendLetters(ws, params.id, a.base);
  }
});
export const DELETE = api(({ ws, params }) => removeSeason(ws, params.id));
