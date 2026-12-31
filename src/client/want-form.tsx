"use client";
import { useState } from "react";
import type { WantFacts } from "@/product/shapes";
import { hoursText, SHORT, SIZES, type Want, wantText, WEEK } from "@/product/view";
import { Chips, Num, Pick, Say, Text, Time, useRun } from "./bits";

type Names = { id: string; name: string; sports: string[] }[];
export const blank = (sport: string): WantFacts => ({ id: "", name: "", kind: "practice", sport, size: 2, minutes: 90, teams: 1, each: 1, days: [1, 2, 3, 4, 5], from: 960, to: 1260, fields: [], last: [] });
const times = (w: Pick<WantFacts, "kind" | "teams" | "each">) => (w.kind === "game" ? w.each : w.teams * w.each);
function One({ w, set, drop, sports, fields, n }: { w: WantFacts; set: (w: WantFacts) => void; drop: (() => void) | null; sports: string[]; fields: Names; n: number }) {
  const put = <K extends keyof WantFacts>(k: K, v: WantFacts[K]) => set({ ...w, [k]: v }), mine = fields.filter((f) => f.sports.includes(w.sport));
  return (
    <fieldset className="want"><legend>{w.name || `Request ${n}`}</legend>
      <div className="grid"><Text label="What is it for?" hint="Such as U10 practice or Saturday games" value={w.name} set={(v) => put("name", v)} max={60} required />
        <Pick label="Practice or games" value={w.kind} set={(kind) => set({ ...w, kind, ...(kind === "game" ? { teams: Math.max(2, w.teams), days: [6] } : { each: Math.min(7, w.each) }) })} options={[["practice", "Practice"], ["game", "Games"]]} />
        <Pick label="Sport" value={w.sport} set={(sport) => set({ ...w, sport, fields: [] })} options={[...new Set([w.sport, ...sports])].map((s) => [s, s])} />
        <Pick label="Smallest field that works" value={w.size} set={(v) => put("size", v)} options={[[1, "Small"], [2, "Middle"], [3, "Full size"]]} />
        <Num label="Teams" value={w.teams} set={(v) => put("teams", v)} min={w.kind === "game" ? 2 : 1} max={60} />
        {w.kind === "game" ? <Num label="Games a week" value={w.each} set={(v) => put("each", v)} min={1} max={60} /> : <Num label="Practices a week for each team" value={w.each} set={(v) => put("each", v)} min={1} max={7} />}
        <Pick label="How long each time" value={w.minutes} set={(v) => put("minutes", v)} options={[...new Set([45, 60, 75, 90, 105, 120, 150, 180, w.minutes])].sort((a, b) => a - b).map((m) => [m, `${m} minutes`])} />
        <Time label="Not before" value={w.from} set={(v) => put("from", v)} step={30} /><Time label="Done by" value={w.to} set={(v) => put("to", v)} step={30} /></div>
      <Chips label="Days that work" value={w.days} set={(v) => put("days", v)} options={WEEK.map((d) => [d, SHORT[d]])} />
      {mine.length > 1 && <details><summary>Fields you would like most</summary><Chips label="Up to five, in your order" value={w.fields} set={(v) => put("fields", v.slice(0, 5))} options={mine.map((f) => [f.id, `${w.fields.includes(f.id) ? `${w.fields.indexOf(f.id) + 1}. ` : ""}${f.name}`])} /></details>}
      {w.last.length > 0 && <p className="hint">Held {w.last.length} {w.last.length === 1 ? "place" : "places"} like this last season.</p>}
      <p className="row"><strong>{times(w)} {times(w) === 1 ? "time" : "times"} a week, {hoursText((times(w) * w.minutes) / 60)}</strong>{drop && <button type="button" className="quiet" onClick={drop}>Remove this request</button>}</p>
    </fieldset>
  );
}
/** What a league needs. Used by the department and by the league itself. */
export function WantForm({ wants, note, fields, sports, by, save, button }: { wants: Want[]; note: string; fields: Names; sports: string[]; by?: string; button: string; save: (a: { wants: WantFacts[]; note: string; by: string }) => Promise<string | void> }) {
  const [list, setList] = useState<WantFacts[]>(wants.length ? wants : [blank(sports[0] ?? "Soccer")]), [text, setText] = useState(note), [who, setWho] = useState(by ?? ""), { busy, error, note: said, run } = useRun();
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(() => save({ wants: list, note: text, by: who })); }}>
      {list.map((w, i) => <One key={w.id || i} n={i + 1} w={w} sports={sports} fields={fields} set={(x) => setList(list.map((y, k) => (k === i ? x : y)))} drop={list.length > 1 ? () => setList(list.filter((_, k) => k !== i)) : null} />)}
      {list.length < 20 && <p><button type="button" className="secondary" onClick={() => setList([...list, blank(list.at(-1)?.sport ?? sports[0] ?? "Soccer")])}>Add another request</button></p>}
      <label className="field"><span>Anything else we should know?</span><textarea rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} /></label>
      {by !== undefined && <Text label="Your name" value={who} set={setWho} max={60} required />}
      <Say error={error} note={said} /><button type="submit" disabled={busy}>{button}</button>
    </form>
  );
}
/** A request in one line for each part. */
export const Wants = ({ wants }: { wants: Want[] }) => <ul className="wants">{wants.map((w) => <li key={w.id}><strong>{w.name}</strong><span>{w.sport}, {SIZES[w.size].toLowerCase()} field. {wantText(w)}.</span></li>)}</ul>;

