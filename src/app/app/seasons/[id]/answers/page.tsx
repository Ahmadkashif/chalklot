import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswersDesk } from "@/client/answers-desk";
import { readSeason } from "@/product/seasons";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Answers" };
export default async function Page({ params }: PageProps<"/app/seasons/[id]/answers">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("season", id)) notFound(); const view = readSeason(ws, id);
  return <AnswersDesk first={view} me={ws.userName} />;
}
