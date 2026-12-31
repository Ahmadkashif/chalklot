import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AskDesk } from "@/client/ask-desk";
import { readSeason } from "@/product/seasons";
import { readLeagues } from "@/product/town";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Requests" };
export default async function Page({ params }: PageProps<"/app/seasons/[id]/requests">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("season", id)) notFound(); const view = readSeason(ws, id);
  return <AskDesk first={view} others={readLeagues(ws).filter((l) => !view.entries.some((e) => e.league === l.id))} />;
}
