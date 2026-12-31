import Link from "next/link";
import type { ReactNode } from "react";
import { Turf } from "./turf";
/** The frame of the pages before the app: sign in, sign up, reset, join. */
export function Door({ title, children, foot }: { title: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="door">
      <main>
        <Link href="/" className="logo"><img src="/logo.svg" alt="Chalklot, home" width="170" height="40" /></Link>
        <h1>{title}</h1>
        {children}
        {foot && <div className="door-foot">{foot}</div>}
      </main>
      <aside aria-hidden="true"><Turf sports={["Soccer", "Lacrosse"]} /><Turf sports={["Baseball"]} /><Turf sports={["Flag football"]} /><Turf sports={["Soccer"]} /></aside>
    </div>
  );
}
