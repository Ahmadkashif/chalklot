"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dateText, type Entry, hoursText, type LeagueRow, type SeasonView } from "@/product/view";
import { hours } from "@/engine/types";
import { ShareLink } from "./account-forms";
import { mailed, Pick, Say, Sheet, useRun, useSeason } from "./bits";
import { GroupPick } from "./group-pick";
import { SeasonHead } from "./season-head";
import { send } from "./send";
import { WantForm, Wants } from "./want-form";

export function AskDesk({ first, others }: { first: SeasonView; others: LeagueRow[] }) {
  const desk = useSeason(first), { view: v, busy } = desk, router = useRouter(), [open, setOpen] = useState<string | null>(null), [join, setJoin] = useState(""), [link, setLink] = useState<{ id: string; share: Parameters<typeof ShareLink>[0]["link"] } | null>(null), { error, run, busy: running } = useRun();
  const name = (e: Entry) => v.leagues.find((l) => l.id === e.league)!, asked = v.entries.filter((e) => e.askedAt), wait = v.entries.filter((e) => !e.askedAt), chosen = v.entries.find((e) => e.id === open), sports = [...new Set(v.fields.flatMap((f) => f.sports))].sort(), sort = (l: Entry[]) => [...l].sort((a, b) => name(a).name.localeCompare(name(b).name)), linked = link && v.entries.find((e) => e.id === link.id);
  const row = (e: Entry) => { const l = name(e), total = e.wants.reduce((n, w) => n + hours(w), 0); return <li key={e.id} className="ask-row"><div className="ask-who"><strong>{l.name}</strong>{v.doc.policy.groups.some((g) => g.id === l.group) ? <small>{v.doc.policy.groups.find((g) => g.id === l.group)!.name}</small> : v.doc.policy.groups.length > 0 && <GroupPick league={l} groups={v.doc.policy.groups} />}</div>
    <div>{e.askedAt ? <><Wants wants={e.wants} />{e.note && <p className="quote">{e.note}</p>}<small>{hoursText(total)} a week. Sent by {e.askedBy}, {dateText(e.askedAt.slice(0, 10), false)}</small></> : <p>{e.wants.length ? "Last season's request is on their page. They have not confirmed it yet." : "Nothing yet."}</p>}</div>
    <div className="buttons"><button type="button" className="secondary small" onClick={() => setOpen(e.id)}>{e.askedAt ? "Change" : "Enter it for them"}<span className="sr">, {l.name}</span></button><button type="button" className="secondary small" disabled={running} onClick={() => run(async () => { const out = await send<{ link: Parameters<typeof ShareLink>[0]["link"] }>("/api/shares", { kind: "entry", id: e.id, do: "make" }); setLink({ id: e.id, share: out.link }); })}>Their link<span className="sr">, {l.name}</span></button>{!v.doc.slots.some((s) => s.league === e.league) && <button type="button" className="quiet" disabled={running} onClick={() => run(async () => { await send(`/api/entries/${e.id}`, {}, "DELETE"); router.refresh(); })}>Not this season<span className="sr">, {l.name}</span></button>}</div></li>; };
  return (
    <><SeasonHead desk={desk} />
      {!v.entries.length ? <section className="empty"><h2>Add the leagues first</h2><p>Each league gets a link of its own, where it says which fields it needs. It doesn&apos;t need an account.</p><p><a className="button" href="/app/leagues">Add leagues</a></p></section> : <>
        <div className="ask-top"><div><h2>{asked.length} of {v.entries.length} leagues have asked</h2><p>Requests are due by {dateText(v.doc.due)}. A late one can still be typed in here.</p></div>{wait.length > 0 && <div className="stack"><button type="button" disabled={busy} onClick={() => desk.post({ ask: "invite" }, (o) => mailed(o, "email sent", "emails sent"))}>Email the {wait.length} still to answer</button></div>}</div>
        <Say error={error} />
        {wait.length > 0 && <section aria-labelledby="wait"><h3 id="wait">Still to answer</h3><ul className="asks">{sort(wait).map(row)}</ul></section>}
        {asked.length > 0 && <section aria-labelledby="in"><h3 id="in">In</h3><ul className="asks">{sort(asked).map(row)}</ul></section>}</>}
      {others.length > 0 && <div className="inline"><Pick label="Add a league to this season" value={join} set={setJoin} options={[["", "Pick a league"], ...others.map((l): [string, string] => [l.id, l.name])]} /><button type="button" className="secondary" disabled={!join || running} onClick={() => run(async () => { await send(`/api/seasons/${v.id}/entries`, { league: join }); setJoin(""); router.refresh(); })}>Add</button></div>}
      {chosen && <Sheet title={`Request of ${name(chosen).name}`} close={() => setOpen(null)}><WantForm wants={chosen.wants} note={chosen.note} fields={v.fields} sports={sports} button="Save the request" save={async ({ wants, note }) => { await send(`/api/entries/${chosen.id}`, { ask: "request", wants, note }); setOpen(null); router.refresh(); }} /></Sheet>}
      {linked && <Sheet title={`Link of ${name(linked).name}`} close={() => setLink(null)}><p>Whoever has this link can send the request, answer the letter and build the games of this one league. Nothing else opens with it.</p><ShareLink key={linked.id} kind="entry" id={linked.id} link={link!.share} /></Sheet>}
    </>
  );
}
