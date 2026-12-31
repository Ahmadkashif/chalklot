import { z } from "zod";
import { addEntry } from "@/product/entries";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => { ws.data.get("season", params.id, "That season"); return { entry: addEntry(ws, params.id, (await body(z.object({ league: z.string().max(64) }))).league) }; });
