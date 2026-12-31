// DRAFT. A lawyer must review this page before launch, and the owner must add the company's name, address and governing law.
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", description: "The rules for using Chalklot." };
export default function Page() {
  return (
    <article className="prose">
      <h1>Terms</h1>
      <h2>What you get</h2>
      <p>The use of Chalklot to plan sports fields for as long as your trial or plan runs.</p>
      <h2>What stays with you</h2>
      <p>Your fields, rules, requests, plans and letters are yours. You can download them at any time.</p>
      <h2>What you are responsible for</h2>
      <p>The decision who gets a field, and that your rules match your policy and the law. Chalklot works from what you enter and suggests a plan. A person in your department approves it. Whether a field is safe to play on is also your decision. Enter only leagues that expect to hear from you.</p>
      <h2>What is not allowed</h2>
      <p>Sending messages that people did not ask for, trying to reach other people&apos;s data, or disturbing the service.</p>
      <h2>Paying and stopping</h2>
      <p>Plans are paid by the month and can be ended at any time. They then run to the end of the month that was paid.</p>
      <h2>If something goes wrong</h2>
      <p>We fix faults as fast as we can. We can&apos;t promise that the service never stops, so keep a printed copy of the week plan.</p>
    </article>
  );
}
