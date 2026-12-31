import { z } from "zod";
import { days, freeFor } from "@/engine";
import { readSeason } from "@/product/seasons";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
/** Free places for one lost date. */
export const GET = api(({ ws, req, params }) => {
  const v = readSeason(ws, params.id), { slot, date } = z.object({ slot: z.string().max(64), date: z.iso.date() }).parse(Object.fromEntries(new URL(req.url).searchParams)), d = v.doc, all = days(d.slots, v.fields, d, d.shut, d.moves), day = all.find((x) => x.id === `${slot}_${date}`), want = v.entries.flatMap((e) => e.wants).find((w) => w.id === day?.want);
  if (!day || !want) throw new Oops(404, "That time is not in the plan any more.");
  return { free: freeFor(day, want, all, v.fields, { from: d.from, to: d.to, dark: d.dark }, d.shut, day.date) };
});
