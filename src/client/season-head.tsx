"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { dateText } from "@/product/view";
import { type Desk, Say, Sheet, useRun } from "./bits";
import { InfoFields } from "./season-form";
import { send } from "./send";
const TABS: [string, string][] = [["/requests", "Requests"], ["/rules", "Rules"], ["", "Plan"], ["/answers", "Answers"], ["/days", "Rain days"]];
/** Name, state, undo and the five steps of a season. The same on each of its pages. */
export function SeasonHead({ desk }: { desk: Desk }) {
  const { view: v, busy, error, note } = desk, path = usePathname(), base = `/app/seasons/${v.id}`, [edit, setEdit] = useState(false), [info, setInfo] = useState(v.doc), del = useRun(), router = useRouter();
  const state = !v.approved ? "Draft" : !v.same ? "Changed since it was approved" : v.approved.sentAt ? `Sent ${dateText(v.approved.sentAt.slice(0, 10), false)}` : "Approved, not sent";
  return (
    <header className="season-head">
      <div className="row"><div><h1>{v.doc.name}</h1><p>{dateText(v.doc.from)} to {dateText(v.doc.to)} <span className="state" data-state={!v.approved ? "draft" : !v.same ? "changed" : "ok"}>{state}</span></p></div>
        <div className="buttons">{v.undo && <button type="button" className="secondary" disabled={busy} title={v.undo} onClick={() => desk.post({ ask: "undo" })}>Undo<span className="sr">: {v.undo}</span></button>}<button type="button" className="secondary" onClick={() => { setInfo(v.doc); setEdit(true); }}>Dates and name</button></div></div>
      <nav aria-label="Steps of the season" className="tabs">{TABS.map(([to, t]) => <Link key={to} href={base + to} aria-current={path === base + to ? "page" : undefined}>{t}</Link>)}</nav>
      <Say error={error} note={note} />
      {edit && <Sheet title="Dates and name" close={() => setEdit(false)}><form onSubmit={async (e) => { e.preventDefault(); const { name, from, to, due, dark } = info; if (!(await desk.change({ do: "info", name, from, to, due, dark }))) setEdit(false); }}><InfoFields v={info} set={(x) => setInfo({ ...info, ...x })} /><Say error={error} /><button type="submit" disabled={busy}>Save</button></form>
        <details><summary>Delete this season</summary><div className="stack"><p>This deletes its requests, plan, letters and games for everyone. It can&apos;t be undone.</p><Say error={del.error} /><button type="button" className="danger" disabled={del.busy} onClick={() => del.run(async () => { await send(base.replace("/app", "/api"), {}, "DELETE"); router.push("/app"); })}>Delete {v.doc.name}</button></div></details></Sheet>}
    </header>
  );
}
