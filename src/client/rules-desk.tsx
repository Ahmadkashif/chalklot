"use client";
import { useState } from "react";
import type { SeasonView } from "@/product/view";
import { Say, useSeason } from "./bits";
import { GroupPick } from "./group-pick";
import { PolicyForm, PresetPick, Source, startPolicy } from "./policy-form";
import { SeasonHead } from "./season-head";
export function RulesDesk({ first }: { first: SeasonView }) {
  const desk = useSeason(first), v = desk.view, sports = [...new Set(v.fields.flatMap((f) => f.sports))].sort(), [policy, setPolicy] = useState(v.doc.policy), [preset, setPreset] = useState(v.doc.preset), [at, setAt] = useState(v.version), changed = JSON.stringify([policy, preset]) !== JSON.stringify([v.doc.policy, v.doc.preset]);
  if (at !== v.version) { setAt(v.version); setPolicy(v.doc.policy); setPreset(v.doc.preset); }
  const lost = v.leagues.filter((l) => !policy.groups.some((g) => g.id === l.group));
  return <><SeasonHead desk={desk} /><form className="rules" onSubmit={(e) => { e.preventDefault(); void desk.change({ do: "policy", preset, policy }); }}>
    <PresetPick value={preset} set={(id) => { setPreset(id); setPolicy(startPolicy(id, sports)); }} /><Source id={preset} />
    {lost.length > 0 && policy.groups.length > 0 && <div className="note"><p><strong>{lost.map((l) => l.name).join(", ")}</strong> {lost.length === 1 ? "is" : "are"} in no group of these rules, and so {lost.length === 1 ? "comes" : "come"} last.{changed && " Save the rules first, then pick a group here."}</p>{!changed && <div className="grid">{lost.map((l) => <GroupPick key={l.id} league={l} groups={policy.groups} />)}</div>}</div>}
    <PolicyForm policy={policy} set={setPolicy} sports={sports} /><Say error={desk.error} />
    <div className="save-bar"><button type="submit" disabled={!changed || desk.busy}>Save the rules</button><p data-calm={!changed || undefined}>{changed ? "Not saved yet." : v.doc.slots.length ? "Saved. New rules change the shares at once. The times move only when you plan again." : "Saved."}</p></div></form></>;
}
