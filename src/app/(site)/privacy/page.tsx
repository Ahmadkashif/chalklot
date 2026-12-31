// DRAFT. A lawyer must review this page before launch, and the owner must add the company's name and address.
import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacy", description: "What we store, why, and how to delete it." };
export default function Page() {
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <h2>What we store</h2>
      <p><strong>About you:</strong> your name, email address, a scrambled form of your password, and the address your device connects from, which we use to stop misuse.</p>
      <p><strong>About your department:</strong> fields, rules, seasons and plans, and who approved them. For each league: its name, a contact person with an email address, the number of players, its requests, appeals and answers.</p>
      <p><strong>From leagues:</strong> the names of teams, coaches and referees that they type in. We ask for no names or birthdays of children, so please don&apos;t enter them.</p>
      <p><strong>On your device:</strong> a sign-in cookie, and nothing else.</p>
      <h2>What we don&apos;t do</h2>
      <p>We don&apos;t sell data, show advertising or use tracking cookies.</p>
      <h2>Who else handles it</h2>
      <p>The companies that send our email and, once they are switched on, take our payments. They get only what they need for that.</p>
      <h2>Leagues</h2>
      <p>The department decides which leagues to enter. If you want your details changed or deleted, ask the department, or <Link href="/contact">write to us</Link>. Public agencies may have to keep or publish records by law, and that is up to them.</p>
      <h2>How long we keep it</h2>
      <p>Until you delete it. Deleting a season, a workspace or your account deletes its data at once from the live system. Backups are overwritten later. Sample towns are deleted after about 24 hours.</p>
      <h2>Your rights</h2>
      <p>You can download or delete your data yourself, under Department and Account. For anything else, <Link href="/contact">write to us</Link>.</p>
    </article>
  );
}
