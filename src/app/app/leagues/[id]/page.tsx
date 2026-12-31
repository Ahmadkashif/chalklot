import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeaguePage } from "@/client/league-page";
import { getEntry, leagueView } from "@/product/entries";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Letter and games" };
export default async function Page({ params }: PageProps<"/app/leagues/[id]">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("entry", id)) notFound(); const { row } = getEntry(ws, id), v = leagueView(ws, id);
  return <div className="league-page"><p><Link href={`/app/seasons/${row.season_id}/answers`}>Back to {v.season.name}</Link></p><h1>{v.league.name}</h1><LeaguePage first={v} path={`/api/entries/${id}`} staff /></div>;
}
