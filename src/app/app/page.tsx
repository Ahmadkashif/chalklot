import type { Metadata } from "next";
import Link from "next/link";
import { listSeasons, type SeasonLine } from "@/product/seasons";
import { readFields, readLeagues } from "@/product/town";
import { dateText } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Seasons" };
/** The next thing somebody has to do for this season. */
function next(s: SeasonLine): [string, string, "todo" | "ok"] {
  if (s.appeals) return [`Answer ${s.appeals} ${s.appeals === 1 ? "appeal" : "appeals"}`, "/answers", "todo"];
  if (s.approved && s.same) return s.sent ? [`${s.accepted} of ${s.asked} accepted`, "/answers", "ok"] : ["Send the letters", "/answers", "todo"];
  if (s.approved) return ["Changed, approve it again", "/answers", "todo"];
  if (!s.asked) return ["Collect the requests", "/requests", "todo"];
  if (!s.slots) return ["Make the plan", "", "todo"];
  return [s.faults ? `Solve ${s.faults} broken ${s.faults === 1 ? "rule" : "rules"}` : "Look it over and approve", s.faults ? "" : "/answers", "todo"];
}
export default async function Page() {
  const ws = await pageWorkspace(), seasons = listSeasons(ws), day = today(ws), fields = readFields(ws).length, leagues = readLeagues(ws).length;
  if (!seasons.length) return (
    <section className="empty"><h1>Plan your next season</h1><p>Do it once with the fields and leagues you have now. Then you see how the shares fall under your own rules.</p>
      <ol className="first"><li data-done={fields > 0 || undefined}><Link href="/app/fields">Add your fields</Link><span>{fields ? `${fields} in` : "Sports, hours and lights"}</span></li><li data-done={leagues > 0 || undefined}><Link href="/app/leagues">Add your leagues</Link><span>{leagues ? `${leagues} in` : "Type them or paste a list"}</span></li><li><Link href="/app/seasons/new">Start a season</Link><span>Dates and your allocation policy</span></li><li><span className="later">Send each league its link</span><span>They ask for what they need, without an account</span></li><li><span className="later">Make the plan, approve it, send the letters</span><span>Each letter says why</span></li></ol>
      <p><Link className="button big" href={!fields ? "/app/fields?add=1" : !leagues ? "/app/leagues" : "/app/seasons/new"}>{!fields ? "Add your first field" : !leagues ? "Add your leagues" : "Start a season"}</Link></p></section>
  );
  return (
    <><div className="row"><h1>Seasons</h1><Link className="button" href="/app/seasons/new">Start a season</Link></div>
      <ul className="seasons">{seasons.map((s) => { const [what, to, tone] = next(s), now = s.from <= day && day <= s.to; return (
        <li key={s.id} data-now={now || undefined}><div><h2><Link href={`/app/seasons/${s.id}`}>{s.name}</Link></h2><p>{dateText(s.from)} to {dateText(s.to)}{now && <b> On now</b>}</p></div>
          <dl><div><dt>Leagues asked</dt><dd>{s.asked} of {s.leagues}</dd></div><div><dt>Times a week</dt><dd>{s.slots}</dd></div><div><dt>Not placed</dt><dd>{s.missing}</dd></div></dl>
          <p className="buttons"><Link className={tone === "todo" ? "button" : "button secondary"} href={`/app/seasons/${s.id}${to}`}>{what}<span className="sr">, {s.name}</span></Link>{now && s.sent && <Link className="button secondary" href={`/app/seasons/${s.id}/days`}>Rain days</Link>}</p></li>); })}</ul>
    </>
  );
}
