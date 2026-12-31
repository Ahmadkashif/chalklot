import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { clay, linesOf } from "@/client/turf";
import { billingOn } from "@/server/plans";
export const metadata: Metadata = { title: "Pricing", description: "Two plans by the number of fields, with public prices. No card to try it." };
export const dynamic = "force-dynamic";
export default function Page() {
  const on = billingOn();
  return (
    <div className="pricing">
      <header><h1>Priced by the number of fields</h1><p>Leagues never pay, and there is no limit on them.</p>{!on && <p className="notice">Free while we&apos;re starting out. We&apos;ll ask before we charge.</p>}</header>
      <svg width="0" height="0" aria-hidden="true" className="defs"><defs><g id="pitch"><rect width="120" height="80" fill="#1E7049" /><g fill="none" stroke="#FAFCF7" strokeWidth="2">{linesOf("soccer")}</g></g><g id="ball"><path d="M60 79L14 33A64 64 0 0 1 106 33Z" fill="#1E7049" /><g fill="none" stroke="#FAFCF7" strokeWidth="2">{clay}{linesOf("baseball")}</g></g></defs></svg>
      <div className="plans">{product.plans.map((p) => { const cols = p.limits.fields > 40 ? 16 : 5, rows = Math.ceil(p.limits.fields / cols); return (
        <section key={p.id} aria-labelledby={p.id} data-plan={p.id}>
          <svg viewBox={`0 0 ${cols * 132 + 12} ${rows * 92 + 12}`} role="img" aria-label={`${p.limits.fields} fields from above`}>{Array.from({ length: p.limits.fields }, (_, k) => <use key={k} href={k % 5 === 3 ? "#ball" : "#pitch"} x={12 + (k % cols) * 132} y={12 + Math.floor(k / cols) * 92} />)}</svg>
          <div><h2 id={p.id}>{p.name}</h2><p className="price"><strong>${p.monthly}</strong> a month</p><p>{p.limits.fields} fields, {p.limits.seasons} seasons that are not over, {p.limits.members} people on staff</p></div>
        </section>); })}</div>
      <p className="center"><Link className="button big" href="/sign-up">{on ? `Try it free for ${product.trialDays} days` : "Plan your season"}</Link></p>
      <dl className="asks">
        <div><dt>What is in each plan?</dt><dd>Everything: requests, plans, letters, rain days, game schedules and downloads.</dd></div>
        <div><dt>Does half a field count as a field?</dt><dd>No. A field that two teams can share is still one field.</dd></div>
        <div><dt>We are a league, not a department.</dt><dd>The Town plan works if you rent your own fields. Add yourself as the only league.</dd></div>
        <div><dt>What if we stop?</dt><dd>You can still read and download everything. You can&apos;t make changes until you choose a plan.</dd></div>
      </dl>
    </div>
  );
}
