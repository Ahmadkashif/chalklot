import type { Metadata } from "next";
import { LeaguesDesk } from "@/client/leagues-desk";
import { groupsOf } from "@/product/seasons";
import { readLeagues } from "@/product/town";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Leagues" };
export default async function Page() { const ws = await pageWorkspace(); return <LeaguesDesk leagues={readLeagues(ws)} groups={groupsOf(ws)} />; }
