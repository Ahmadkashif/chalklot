import type { Metadata } from "next";
import Link from "next/link";
import { StudyVests } from "@/client/study-vests";
import { PRESETS } from "@/engine/presets";
import { study } from "@/engine/study";
import { dateText } from "@/product/view";
export const metadata: Metadata = { title: "Rules and tests", description: "The city policies you can start from, how shares are worked out, and how we tested the plans on a real season." };
const n = (x: number) => Math.round(x).toLocaleString("en-US"), one = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 1 });
export default function Page() {
  const s = study["x1.5"];
  return (
    <article className="method">
      <header><h1>Whose rules, and how well they are kept</h1></header>
      <section aria-labelledby="read"><h2 id="read">Three policies we have read</h2><p>These are our own words. Policies change, so read the city&apos;s text before you use one.</p>
        <div className="read">{PRESETS.filter((p) => p.link).map((p) => <section key={p.id}><h3>{p.city}</h3><p><a href={p.link}>{p.title}</a>, {p.dated}. We read it on {dateText(p.read)}.</p><h4>What it says</h4><ul className="dots">{p.says.map((x) => <li key={x}>{x}</li>)}</ul><h4>What we decided</h4><ul className="dots">{p.ours.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</div></section>
      <section aria-labelledby="shares"><h2 id="shares">How a share is worked out</h2>
        <div className="cols"><p>Say a town has 100 field hours a week, and two soccer clubs in the same group. One has 300 players from town and the other 100. The shares are 75 and 25 hours. If the smaller club asks for 10, the other 15 go to the larger one, up to the limit you set.</p><p>A group is served in full before the next one. Soccer fields and ball diamonds are shared out apart, because a diamond is no use to a soccer club. A practice on half a field counts as half. Hours that nobody asked for, such as a quiet Sunday morning, are left out, so they don&apos;t make the shares look larger than they are.</p></div></section>
      <section aria-labelledby="test"><h2 id="test">Tested on a real season</h2><StudyVests />
        <div className="wide" tabIndex={0} role="region" aria-label="Results of the test"><table><thead><tr><th scope="col">How the fields are given out</th><th scope="col">Hours used a week</th><th scope="col">Groups under 75% of their share</th><th scope="col">Groups with nothing</th><th scope="col">Worst group gets</th></tr></thead><tbody>
          <tr><th scope="row">First come, first served</th><td>{n(s.first.hours)}</td><td>{one(s.first.below)}</td><td>{one(s.first.none)}</td><td>{Math.round(s.first.worst * 100)}%</td></tr>
          <tr><th scope="row">A draft in a drawn order</th><td>{n(s.draft.hours)}</td><td>{one(s.draft.below)}</td><td>{one(s.draft.none)}</td><td>{Math.round(s.draft.worst * 100)}%</td></tr>
          <tr className="ours"><th scope="row">Chalklot</th><td>{n(s.ours.hours)}</td><td>{s.ours.below}</td><td>{s.ours.none}</td><td>{Math.round(s.ours.worst * 100)}%</td></tr></tbody></table></div>
        <div className="cols"><p>In fall 2023 Washington, DC gave {study.leagues} groups {study.weekly} weekly places on {study.fields} fields, about {n(study.x1.asked)} hours a week. We let them ask for {n(s.asked)} hours, with an hour more room before and after. The first two rows are averages of 20 random orders. The best of the 20 first come, first served plans used {n(s.first.bestHours)} hours.</p>
          <p>What this doesn&apos;t show: a share is what a policy gives, and we chose the policy for this test. With the season as it really was, all three ways fit every request. The city didn&apos;t take part, and no department has used Chalklot for a real season yet.</p>
          <p>A plan of this size takes about {Math.round(s.seconds)} seconds. A town with ten leagues takes less than one.</p>
          <p><small>Data: Field Permits Issued Fall 2023, <a href="https://dpr.dc.gov/page/seasonal-field-permits">DC Department of Parks and Recreation</a>. We show totals only, and name no group.</small></p></div></section>
      <section aria-labelledby="not"><h2 id="not">What it doesn&apos;t do</h2><p>It doesn&apos;t decide if a wet field can be played on, check insurance, or take payments for permits. When a policy asks for judgment, such as past conduct, that stays with you. <Link href="/contact">Send us your policy</Link> if you can&apos;t set it here.</p></section>
    </article>
  );
}
