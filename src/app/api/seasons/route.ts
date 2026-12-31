import { addSeason, listSeasons } from "@/product/seasons";
import { NewSeason } from "@/product/shapes";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ seasons: listSeasons(ws) }));
export const POST = api(async ({ ws, body }) => ({ view: addSeason(ws, await body(NewSeason)) }));
