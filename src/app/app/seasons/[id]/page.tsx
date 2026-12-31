import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanDesk } from "@/client/plan-desk";
import { readSeason } from "@/product/seasons";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Plan" };
export default async function Page({ params }: PageProps<"/app/seasons/[id]">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find("season", id)) notFound(); const view = readSeason(ws, id);
  return <PlanDesk first={view} />;
}
