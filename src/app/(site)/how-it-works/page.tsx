import type { Metadata } from "next";
import Link from "next/link";
import { OpenSample } from "@/client/sample";
export const metadata: Metadata = { title: "How it works", description: "One season in a parks department, from the first request to the last rain day." };
const S = ({ n, w = 1400, h = 875, alt }: { n: string; w?: number; h?: number; alt: string }) => <img src={`/shots/${n}.webp`} width={w} height={h} alt={alt} loading="lazy" />;
export default function Page() {
  return (
    <div className="how">
      <header><h1>One season, from the first request to the last rain day</h1></header>
      <ol>
        <li><div><h2>Put in the fields</h2><p>Paste them from your spreadsheet: sports, size, lights and hours. Say which fields two teams can share, and how many hours a week the grass can take.</p></div><S n="fields" alt="A list of fields, each drawn with the lines of its sports" /></li>
        <li><div><h2>Collect the requests</h2><p>Each league gets a link to its own form. Last season&apos;s request is already in it. You see who hasn&apos;t answered, and one button reminds them.</p></div><S n="requests" alt="The requests of ten leagues, with three still to answer" /></li>
        <li><div><h2>Set the rules</h2><p>Put the groups in your order. Choose if the hours follow players from town, all players or equal parts, and set a limit for one league.</p></div><S n="rules" alt="The rules: groups in order, how a group shares, and the limit" /></li>
        <li><div><h2>Make the plan</h2><p>All requests are worked out together, so an early email wins nothing. Move or lock any time by hand. If that breaks a rule, you see it at once.</p></div><S n="plan" alt="The plan for one day, with the hours of each league beside it" /></li>
        <li><div><h2>Approve and send</h2><p>You approve with your name. Every league gets its letter, and can accept or appeal until the date you set.</p></div><S n="answers" alt="The answers: who accepted, who appealed and what was replied" /></li>
        <li><div><h2>Live through the weather</h2><p>Close fields for a day or a week. Chalklot looks for free places for everything that was lost.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your season</Link><OpenSample /></div></div><S n="rain" alt="A closed day with the lost games and their new times" /></li>
      </ol>
    </div>
  );
}
