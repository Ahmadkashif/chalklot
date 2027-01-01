import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";
export const metadata: Metadata = { title: "History" };
const WORDS: Record<string, string> = {
  "season.added": "Started", "season.removed": "Deleted", "season.changed": "", "season.undone": "Undid", "season.approved": "Approved", "season.sent": "Sent the letters of", "season.told": "Told the leagues about a closure in", "season.invited": "Asked the leagues for",
  "request.saved": "Request of", "letter.accepted": "Letter accepted by", "letter.appealed": "Appeal of", "appeal.answered": "Answered the appeal of", "league.joined": "Added to a season:", "league.left": "Taken out of a season:",
  "field.added": "Added field", "field.changed": "Changed field", "field.removed": "Removed field", "league.added": "Added league", "league.changed": "Changed league", "league.removed": "Removed league", "department.changed": "Changed the department's details",
  "games.made": "Games made for", "games.moved": "Games moved for", "games.removed": "Games removed for", "referees.changed": "Referees changed for", "link.made": "Made a league's link", "link.stopped": "Switched off a league's link", "workspace.zone": "Changed the time zone", "workspace.exported": "Downloaded everything",
};
const words = (a: string) => WORDS[a] ?? a[0].toUpperCase() + a.slice(1).replace(/[._]/g, " ");
export default async function Page() {
  const ws = await pageWorkspace(), list = history(ws.id, { count: 200 }), { zone } = zoneOf(ws);
  return <><h1>History</h1><p>The last 200 changes, with who made them. The full record is in the export.</p>{!list.length && <p className="note">Nothing has changed yet. Each change you make from now on is listed here.</p>}<ul className="history">{list.map((h) => <li key={h.id}><strong>{[words(h.action), h.action.startsWith("link.") ? "" : h.subject].filter(Boolean).join(" ")}</strong><span>{h.user_name}, <time dateTime={h.at}>{new Date(h.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone })}</time></span></li>)}</ul></>;
}
