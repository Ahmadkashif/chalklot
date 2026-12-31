"use client";
import { useState } from "react";
import { PRESETS } from "@/engine/presets";
import type { Policy } from "@/product/view";
import { Chips, Num, Pick, Text, Tick } from "./bits";
/** Whole percents on the screen, parts of one underneath. */
const pct = (n: number) => Math.round(n * 100);
export const startPolicy = (id: string, sports: string[]): Policy => { const p = structuredClone((PRESETS.find((x) => x.id === id) ?? PRESETS.at(-1)!).policy); return p.inSeason ? { ...p, inSeason: sports } : p; };
export function Source({ id }: { id: string }) {
  const p = PRESETS.find((x) => x.id === id); if (!p) return null;
  return <div className="source">{p.link ? <p>From the <a href={p.link} rel="noreferrer" target="_blank">{p.city.split(",")[0]} {p.title}<span className="sr">, opens a new tab</span></a>, dated {p.dated}. We read it on {p.read}. If your city is not {p.city.split(",")[0]}, use it as a start and change what differs.</p> : <p>{p.ours[0]}</p>}
    {p.link && <details><summary>What it says, and what we decided</summary><div className="two"><div><h3>The document says</h3><ul className="dots">{p.says.map((s) => <li key={s}>{s}</li>)}</ul></div><div><h3>We decided</h3><ul className="dots">{p.ours.map((s) => <li key={s}>{s}</li>)}</ul></div></div></details>}</div>;
}
export function PolicyForm({ policy: p, set, sports }: { policy: Policy; set: (p: Policy) => void; sports: string[] }) {
  const [fresh, setFresh] = useState("");
  const put = <K extends keyof Policy>(k: K, v: Policy[K]) => set({ ...p, [k]: v }), groups = p.groups, move = (i: number, by: number) => { const g = [...groups]; [g[i], g[i + by]] = [g[i + by], g[i]]; put("groups", g); };
  return (
    <div className="stack">
      <fieldset><legend>Who comes first</legend><p className="hint">A group is served in full, up to its limit, before the next one. Leagues in the same group share.</p>
        <ol className="groups">{groups.map((g, i) => <li key={g.id}><input aria-label={`Name of group ${i + 1}`} value={g.name} maxLength={100} onChange={(e) => put("groups", groups.map((x) => (x === g ? { ...g, name: e.target.value } : x)))} /><button type="button" className="secondary small" disabled={!i} onClick={() => move(i, -1)}>Up<span className="sr">, {g.name}</span></button><button type="button" className="secondary small" disabled={i === groups.length - 1} onClick={() => move(i, 1)}>Down<span className="sr">, {g.name}</span></button><button type="button" className="quiet" disabled={groups.length < 2} onClick={() => put("groups", groups.filter((x) => x !== g))}>Remove<span className="sr"> {g.name}</span></button></li>)}</ol>
        <p className="inline"><input aria-label="New group" placeholder="New group" value={fresh} maxLength={100} onChange={(e) => setFresh(e.target.value)} /><button type="button" className="secondary" disabled={!fresh.trim() || groups.length > 14} onClick={() => { let n = groups.length + 1; while (groups.some((g) => g.id === `g${n}`)) n++; put("groups", [...groups, { id: `g${n}`, name: fresh.trim() }]); setFresh(""); }}>Add group</button></p></fieldset>
      <fieldset><legend>How a group shares</legend><div className="grid">
        <Pick label="Hours follow" value={p.by} set={(v) => put("by", v)} options={[["residents", "Players who live in town"], ["players", "All players"], ["equal", "The same for each league"]]} />
        <div className="stack"><Tick value={p.cap !== null} set={(b) => put("cap", b ? .5 : null)}>One league can hold only so much</Tick>{p.cap !== null && <Num label="Most hours one league can hold" unit="% of all hours" value={pct(p.cap)} set={(v) => put("cap", v / 100)} min={5} max={100} />}</div>
        <div className="stack"><Tick value={p.tiers !== null} set={(b) => put("tiers", b ? { at: 500, part: .5 } : null)}>Large leagues share one part of the hours</Tick>{p.tiers && <><Num label="A league is large from" unit="players" value={p.tiers.at} set={(v) => put("tiers", { ...p.tiers!, at: v })} min={1} max={100000} /><Num label="Part for large leagues" unit="%" value={pct(p.tiers.part)} set={(v) => put("tiers", { ...p.tiers!, part: v / 100 })} min={5} max={95} /></>}</div></div></fieldset>
      <fieldset><legend>Order of placing</legend><Tick value={p.keep} set={(v) => put("keep", v)}>A league keeps last season&apos;s place where it can</Tick><Tick value={p.gamesFirst} set={(v) => put("gamesFirst", v)}>Games are placed before practices</Tick>
        <Tick value={p.inSeason !== null} set={(b) => put("inSeason", b ? sports : null)}>Sports in season come first</Tick>{p.inSeason && <Chips label="In season now" value={p.inSeason} set={(v) => put("inSeason", v)} options={[...new Set([...sports, ...p.inSeason])].map((s) => [s, s])} hint="Requests for the other sports wait until everybody else is served." />}</fieldset>
    </div>
  );
}
export const PresetPick = ({ value, set }: { value: string; set: (id: string) => void }) => <fieldset className="presets"><legend>Start from a policy</legend><div>{PRESETS.map((p) => <label key={p.id}><input type="radio" name="preset" checked={value === p.id} onChange={() => set(p.id)} /><span><strong>{p.city}</strong><small>{p.link ? p.title : "Set every rule yourself"}</small></span></label>)}</div></fieldset>;
