import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RulesDesk } from "@/client/rules-desk";
import { readSeason } from "@/product/seasons";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Rules" };
export default async function Page({ params }: PageProps<"/app/seasons/[id]/rules">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("season", id)) notFound(); const view = readSeason(ws, id);
  return <RulesDesk first={view} />;
}
