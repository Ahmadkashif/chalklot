import { z } from "zod";
import { leagueView } from "@/product/entries";
import { calendar, gameItems, gameSheet, slug } from "@/product/files";
import { gamesPdf } from "@/product/sheet";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";
/** A league's games as a file. */
export const GET = api(async ({ ws, req, params }) => {
  const v = leagueView(ws, params.id), { as, team } = z.object({ as: z.enum(["pdf", "csv", "ics"]), team: z.string().max(64).optional() }).parse(Object.fromEntries(new URL(req.url).searchParams)), g = v.entry.games; if (!g) throw new Oops(409, "Build the games first."); const name = slug(`${v.league.name} games`);
  if (as === "pdf") return download(await gamesPdf(v.league.name, v.season.name, g, v.days, v.fields), `${name}.pdf`, "application/pdf", { inline: true });
  if (as === "csv") return download(gameSheet(g.games, g.teams, v.days, v.fields, (x) => (g.by[x.id] ?? []).map((r) => g.refs.find((y) => y.id === r)?.name).join("; ")), `${name}.csv`, "text/csv; charset=utf-8");
  return download(calendar(`${v.league.name} games`, gameItems(g.games, g.teams, v.days, v.fields, team), new Date()), `${name}.ics`, "text/calendar; charset=utf-8");
});
