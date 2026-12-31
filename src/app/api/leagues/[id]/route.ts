import { LeagueShape } from "@/product/shapes";
import { changeLeague, removeLeague } from "@/product/town";
import { api } from "@/server/api";
export const PUT = api(async ({ ws, params, body }) => { ws.data.get("league", params.id, "That league"); return { league: changeLeague(ws, params.id, await body(LeagueShape)) }; });
export const DELETE = api(({ ws, params }) => removeLeague(ws, params.id));
