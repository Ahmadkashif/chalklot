import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Fields, requests, rules, plans, letters, rain days and game schedules." };
const QA: [string, [string, string][]][] = [
  ["Before the plan", [
    ["How do I bring in my fields?", "Open Fields and use \"Paste a list\". Copy the rows from your spreadsheet with name, sports, size and lights. A field that is like another can also be copied."],
    ["How do I bring in my leagues?", "Open Leagues and use \"Paste a list\". Copy the rows from your spreadsheet with name, contact, email, players and players from town."],
    ["A league has no email address.", "Open Requests, choose \"Their link\" and send it by text. Or type the request in yourself with \"Enter it for them\"."],
    ["A request came in after the deadline.", "The league's page is closed for requests then. You can still type it in under Requests."],
    ["What does the size of a field mean?", "Small, middle or full. A field takes requests of its own size and smaller ones, so an adult team never lands on a U8 field."],
    ["What is \"Too dark to play from\"?", "The hour when a field without lights has to be empty, on the shortest day of the season. You set it once for each season."]]],
  ["The plan", [
    ["Why did a league get less than its share?", "The share comes from your rules and the hours that leagues asked for. When times are placed one after another, a few short gaps can be left over. The plan says for each request what was in the way."],
    ["Can I change the plan by hand?", "Yes. Press a time to move, lock, swap or remove it. A locked time stays where it is when you plan again."],
    ["The plan has broken rules. Can I still approve it?", "Yes, with a written reason. It is kept with your name."],
    ["I changed something after I sent the letters.", "Approve the plan again and send again. Until then the leagues see the plan that was sent."],
    ["Can I go back?", "Undo takes back the last changes one at a time. History shows who did what."]]],
  ["The season", [
    ["Will it tell me if a field can be played on?", "No. You decide, and close the fields. It then shows who is hit and what is free."],
    ["Who tells the leagues about a closed field?", "You do, with \"Email the leagues\" under the closure. Their page shows it at once in any case."],
    ["What can a league see?", "Its own request, times, letter and games. Never the request or the letter of another league. A reason can name a league that has the place."],
    ["A link went to the wrong person.", "Open \"Their link\" under Requests and switch it off. Then make a new one."],
    ["How does a league make its games?", "On its page, after the letter. It enters teams, coaches and how many games each team should play. It can move games, add referees, and download them as CSV or a calendar. You can print them as a PDF from Answers."]]],
];
export default function Page() {
  return (
    <div className="help"><h1>Help</h1>
      {QA.map(([part, all]) => <section key={part} aria-labelledby={part.replace(/ /g, "-")}><h2 id={part.replace(/ /g, "-")}>{part}</h2><div>{all.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>)}
      <p>Something else? <Link href="/contact">Write to us</Link>.</p></div>
  );
}
