import { z } from "zod";
import { LeagueShape } from "@/product/shapes";
import { addLeagues, readLeagues } from "@/product/town";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ leagues: readLeagues(ws) }));
export const POST = api(async ({ ws, body }) => ({ leagues: addLeagues(ws, (await body(z.object({ leagues: z.array(LeagueShape).min(1).max(200) }))).leagues) }));
