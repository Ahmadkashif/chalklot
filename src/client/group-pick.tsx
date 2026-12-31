"use client";
import { useRouter } from "next/navigation";
import type { LeagueRow } from "@/product/view";
import { Pick, Say, useRun } from "./bits";
import { send } from "./send";
/** For a league that is in none of the season's groups: put it in one on the spot. */
export function GroupPick({ league, groups }: { league: LeagueRow; groups: { id: string; name: string }[] }) {
  const { busy, error, run } = useRun(), router = useRouter(), { id, ...facts } = league;
  return <div className="group-pick"><Pick label={`Group for ${league.name}`} value="" set={(group) => { if (group && !busy) void run(async () => { await send(`/api/leagues/${id}`, { ...facts, group }, "PUT"); router.refresh(); }); }} options={[["", "In no group, comes last"], ...groups.map((g): [string, string] => [g.id, g.name])]} /><Say error={error} /></div>;
}
