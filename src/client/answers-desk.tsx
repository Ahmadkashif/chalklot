"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dateText, hoursText, type SeasonView } from "@/product/view";
import { mailed, Say, Text, useRun, useSeason } from "./bits";
import { Shares } from "./plan-desk";
import { SeasonHead } from "./season-head";
import { send } from "./send";

function Reply({ id, name }: { id: string; name: string }) {
  const [text, setText] = useState(""), { busy, error, run } = useRun(), router = useRouter();
  return <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await send(`/api/entries/${id}`, { ask: "reply", reply: text }); router.refresh(); }); }}><label className="field"><span>Your answer to {name}</span><textarea rows={3} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} /></label><Say error={error} /><button type="submit" disabled={busy}>Send the answer</button></form>;
}
export function AnswersDesk({ first, me }: { first: SeasonView; me: string }) {
  const desk = useSeason(first), { view: v, busy } = desk, a = v.approved, [reason, setReason] = useState(""), file = (q: string) => `/api/seasons/${v.id}/file?as=${q}`, ready = a && v.same, missing = v.misses.reduce((n, m) => n + m.missing, 0), waits = v.entries.filter((e) => !e.askedAt).length;
  const rows = v.entries.filter((e) => e.askedAt).map((e) => ({ e, l: v.leagues.find((l) => l.id === e.league)!, s: v.shares.find((s) => s.league === e.league)!, now: a && e.answer?.number === a.number ? e.answer : null })).sort((x, y) => rank(x.now) - rank(y.now) || x.l.name.localeCompare(y.l.name));
  if (!v.doc.slots.length) return <><SeasonHead desk={desk} /><section className="empty"><h2>There is no plan to approve yet</h2><p>Make the plan first. Then a person approves it here, and each league gets its letter.</p><p><Link className="button" href={`/app/seasons/${v.id}`}>Go to the plan</Link></p></section></>;
  return (
    <><SeasonHead desk={desk} />
      {!ready ? <section className="approve" aria-labelledby="ap"><div className="stack"><h2 id="ap">{a ? "The plan has changed. Approve it again" : "Approve the plan"}</h2><p>The program suggests, and you decide. Your name, the date and the exact plan are kept, so you can show later how it was made.</p>
          <ul className="dots"><li>{v.doc.slots.length} times a week for {rows.length} {rows.length === 1 ? "league" : "leagues"}, {missing ? `${missing} not placed` : "nothing missing"}</li>{waits > 0 && <li>{waits} {waits === 1 ? "league has" : "leagues have"} not sent a request, and {waits === 1 ? "gets" : "get"} nothing</li>}<li>{v.faults.length ? `${v.faults.length} broken ${v.faults.length === 1 ? "rule" : "rules"}` : "No broken rules"}</li></ul>
          {v.faults.length > 0 && <><ul className="faults">{v.faults.map((f) => <li key={f.text}>{f.text}</li>)}</ul><Text label="Why you accept this" value={reason} set={setReason} max={500} /></>}
          <p><button type="button" className="big" disabled={busy || (v.faults.length > 0 && reason.trim().length < 5)} onClick={() => desk.post({ ask: "approve", reason })}>Approve as {me}</button></p></div>
          <div className="stack"><h3>Look at the papers first</h3><p className="hint">They are marked as a draft until you approve.</p><p className="buttons"><a className="button secondary" href={file("week")} target="_blank" rel="noreferrer">Week plan, PDF</a><a className="button secondary" href={file("letters")} target="_blank" rel="noreferrer">Letters, PDF</a></p></div></section>
        : <section className="approve" aria-labelledby="ap"><div className="stack"><h2 id="ap">{a.sentAt ? `Sent ${dateText(a.sentAt.slice(0, 10))}` : "Approved. Now send the letters"}</h2><p>Approved by {a.by} on {dateText(a.at.slice(0, 10))}, version {a.number}.{a.reason && ` Reason: ${a.reason}`}</p>{a.sentAt && <div className="facts"><p><b>{rows.filter((r) => r.now?.ok).length}</b> accepted</p><p><b>{rows.filter((r) => r.now && !r.now.ok).length}</b> appealed</p><p><b>{rows.filter((r) => !r.now).length}</b> not answered</p></div>}
          {a.faults.length > 0 && <ul className="faults">{a.faults.map((f) => <li key={f}>{f}</li>)}</ul>}
          {!a.sentAt && <><p>Each league gets an email with a link to its own days, its share, and the reason for each time it didn&apos;t get. It sees no other league.</p><p><button type="button" className="big" disabled={busy} onClick={() => desk.post({ ask: "send" }, (o) => mailed(o, "letter sent", "letters sent"))}>Send {rows.length} {rows.length === 1 ? "letter" : "letters"}</button></p></>}</div>
          <div className="stack"><h3>Files</h3><ul className="files"><li><a href={file("week")} target="_blank" rel="noreferrer">Week plan for the park gate, PDF</a></li><li><a href={file("letters")} target="_blank" rel="noreferrer">All letters, PDF</a></li><li><a href={file("shares")}>Hours and reasons for the board, CSV</a></li><li><a href={file("slots")}>Weekly times, CSV</a></li><li><a href={file("dates")}>Every date, CSV</a></li><li><a href={file("calendar")}>Calendar file for the crew, ICS</a></li></ul></div></section>}
      <section aria-labelledby="who" className="stack"><h2 id="who">{a?.sentAt && v.same ? "What the leagues say" : "What each league gets"}</h2>
        {a?.sentAt ? <ul className="answers">{rows.map(({ e, l, s, now }) => <li key={e.id} data-state={!now ? "wait" : now.ok ? "ok" : now.reply ? "done" : "appeal"}><div className="answer-head"><strong>{l.name}</strong><span>{!now ? "No answer yet" : now.ok ? `Accepted by ${now.by}` : now.reply ? "Appeal, answered" : "Appeal, waiting for you"}</span><small>{hoursText(s.given)} of {hoursText(s.asked)}</small></div>
          {now && !now.ok && <div className="talk"><p><b>{now.by}:</b> {now.text}</p>{now.reply ? <p><b>{now.replyBy}:</b> {now.reply}</p> : <Reply id={e.id} name={now.by} />}</div>}
          <p className="buttons"><Link href={`/app/leagues/${e.id}`}>{e.games ? "Letter and games" : "Letter and dates"}<span className="sr"> of {l.name}</span></Link><a href={file(`letters&league=${l.id}`)} target="_blank" rel="noreferrer">Letter, PDF<span className="sr">, {l.name}</span></a></p></li>)}</ul> : <Shares v={v} chosen={null} />}</section>
    </>
  );
}
const rank = (n: { ok: boolean; reply: string } | null) => (!n ? 1 : n.ok ? 3 : n.reply ? 2 : 0);
