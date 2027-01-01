import type { Metadata } from "next";
import { NewSeason } from "@/client/season-form";
import { listSeasons, readSeason } from "@/product/seasons";
import { readFields } from "@/product/town";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Start a season" };
export default async function Page() {
  const ws = await pageWorkspace(), old = listSeasons(ws), last = old[0] ? readSeason(ws, old[0].id).doc : null, sports = [...new Set(readFields(ws).flatMap((f) => f.sports))].sort();
  return <div className="narrow"><h1>Start a season</h1><NewSeason today={today(ws)} sports={sports.length ? sports : ["Soccer"]} old={old.map(({ id, name }) => ({ id, name }))} policy={last?.policy ?? null} preset={last?.preset ?? "own"} /></div>;
}
