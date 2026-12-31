import Link from "next/link";
import { Hero } from "@/client/hero";
import { OpenSample } from "@/client/sample";
import { StudyVests } from "@/client/study-vests";
import { PRESETS } from "@/engine/presets";
import { study } from "@/engine/study";
import { demo } from "@/product/demo";

export default function Page() {
  return (
    <>
      <section className="hero">
        <div className="hero-words"><h1>Share out your fields by your own rules</h1><div><p>Every league sends its request. Chalklot makes one season plan from your allocation policy, and writes each league its times and the reasons.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your season</Link><OpenSample /></div></div></div>
        <Hero demo={demo()} />
      </section>

      <section className="letter" aria-labelledby="letter">
        <div className="papers"><img src="/shots/letter-1.webp" alt="First page of a letter to a soccer club, with its weekly times" width="800" height="1035" loading="lazy" /><img src="/shots/letter-2.webp" alt="Second page: how the share was worked out, what the club did not get and why, and how to appeal" width="800" height="1035" loading="lazy" /></div>
        <div className="letter-words"><h2 id="letter">When the club president calls, the answer is already written</h2><p>Each league gets a letter with its times, its share, and the reason for every request that didn&apos;t fit. It says how to appeal, and by when.</p><p>The league accepts or appeals from the same page. You answer, and both stay in the record.</p></div>
      </section>

      <section className="season" aria-labelledby="season">
        <div className="season-words"><h2 id="season">{study.leagues} groups and {study.fields} fields, from a real fall season</h2><p>Washington, DC publishes its field permits. We took fall 2023 and let each group ask for more than it had, until the requests were far more than the fields could hold.</p></div>
        <StudyVests />
        <p className="season-foot">Shares here follow the number of players, with nobody above half. Your policy may say something else. <Link href="/method">How we tested it</Link></p>
      </section>

      <section className="rain" aria-labelledby="rain">
        <div><h2 id="rain">Saturday is under water. Who had a game?</h2><p>Close the fields for the day. You see every practice and game that is lost, and which other fields are really free. Move them all with one button, then email the leagues.</p></div>
        <img src="/shots/rain.webp" alt="The rain day screen: fields as strips of grass, and below them the lost games with their new times" width="1400" height="875" loading="lazy" />
      </section>

      <section className="policies" aria-labelledby="policies">
        <h2 id="policies">Start from a policy that is already written</h2>
        <ul>{PRESETS.filter((p) => p.link).map((p) => <li key={p.id}><h3>{p.city}</h3><p>{p.says[0]} {p.says[1]}</p><p><a href={p.link}>{p.title}</a>, {p.dated}</p></li>)}</ul>
        <p>Or set your own: who comes first, what the shares follow, and the most one league may hold.</p>
      </section>

      <section className="games" aria-labelledby="games">
        <div className="phone"><img src="/shots/league.webp" alt="A league's page on a phone, with its games, fields and referees" width="780" height="1520" loading="lazy" /></div>
        <div><h2 id="games">Then the league makes its own game schedule</h2><p>It types in its teams, and the games go into the times you gave. No team plays twice in a day, no coach is needed in two places, and the early starts are shared around.</p><p>It works from a link in the letter. The league needs no account, and you retype nothing.</p></div>
      </section>

      <section className="last"><div><h2>Try it with last season&apos;s requests</h2><p>You already know how that one ended.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your season</Link><Link href="/pricing">See the prices</Link></div></div></section>
    </>
  );
}
