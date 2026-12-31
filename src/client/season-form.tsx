"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { plus } from "@/engine/calendar";
import type { Policy, SeasonDoc } from "@/product/view";
import { Pick, Say, Text, Time, useRun } from "./bits";
import { PolicyForm, PresetPick, Source, startPolicy } from "./policy-form";
import { send } from "./send";

type Facts = Pick<SeasonDoc, "name" | "from" | "to" | "due" | "dark">;
export const InfoFields = ({ v, set }: { v: Facts; set: (v: Facts) => void }) => <div className="grid">
  <Text label="Name" hint="Such as Spring 2027" value={v.name} set={(name) => set({ ...v, name })} max={80} required /><Text label="First day" type="date" value={v.from} set={(from) => set({ ...v, from })} required /><Text label="Last day" type="date" value={v.to} set={(to) => set({ ...v, to })} required />
  <Text label="Requests are due by" type="date" hint="The links stop taking requests after this day." value={v.due} set={(due) => set({ ...v, due })} required /><Time label="Too dark to play from" hint="On the shortest day of the season. Fields without lights are empty after this." value={v.dark} set={(dark) => set({ ...v, dark })} from={960} to={1290} /></div>;
export function NewSeason({ today, sports, old, policy: first, preset: at }: { today: string; sports: string[]; old: { id: string; name: string }[]; policy: Policy | null; preset: string }) {
  const [v, setV] = useState<Facts>({ name: "", from: plus(today, 56), to: plus(today, 126), due: plus(today, 28), dark: 1125 }), [preset, setPreset] = useState(first ? at : "own"), [policy, setPolicy] = useState<Policy>(first ?? startPolicy("own", sports)), [copy, setCopy] = useState(old[0]?.id ?? ""), { busy, error, run } = useRun(), router = useRouter();
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(async () => { const { view } = await send<{ view: { id: string } }>("/api/seasons", { ...v, preset, policy, copy: copy || null }); router.push(`/app/seasons/${view.id}/requests`); }); }}>
      <InfoFields v={v} set={setV} />
      {old.length > 0 && <Pick label="Bring the requests of an earlier season" value={copy} set={setCopy} options={[...old.map((s): [string, string] => [s.id, s.name]), ["", "No, start with empty requests"]]} hint="Each league sees its old request and confirms or changes it. The program also knows which place each one had." />}
      <h2>Your allocation policy</h2>
      <PresetPick value={preset} set={(id) => { setPreset(id); setPolicy(startPolicy(id, sports)); }} /><Source id={preset} />
      <details className="fold"><summary>Look at the rules and change them</summary><PolicyForm policy={policy} set={setPolicy} sports={sports} /></details>
      <Say error={error} /><button type="submit" disabled={busy}>Start this season</button>
    </form>
  );
}
