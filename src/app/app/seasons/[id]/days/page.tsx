import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DaysDesk } from "@/client/days-desk";
import { readSeason } from "@/product/seasons";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Rain and closures" };
export default async function Page({ params }: PageProps<"/app/seasons/[id]/days">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("season", id)) notFound(); const view = readSeason(ws, id);
  return <DaysDesk first={view} today={today(ws)} />;
}
