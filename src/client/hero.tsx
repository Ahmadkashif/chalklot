"use client";
import { useState } from "react";
import type { Demo } from "@/product/demo";
import { clay, linesOf } from "./turf";

const VEST: [string, string][] = [["#1D4ED8", "#fff"], ["#C8102E", "#fff"], ["#8ED8FF", "#14281C"], ["#FFD23F", "#14281C"], ["#FF8A3D", "#14281C"], ["#6B2FB3", "#fff"]];
const TEXT = { residents: "Players from town", players: "All players", equal: "Equal parts" };
/** Where each field lies in the park: left, top, turn, scale. */
const AT: [number, number, number, number][] = [[34, 34, -4, 1.72], [262, 20, -4, 1.72], [500, 4, 7, 2.1], [70, 290, 5, 1.72], [298, 308, 5, 1.72], [532, 268, -8, 1.9]];
const BALL = [2, 5], TREES: [number, number, number][] = [[14, 208, 17], [40, 224, 12], [232, 214, 15], [476, 190, 19], [500, 208, 13], [742, 214, 20], [716, 232, 14], [24, 300, 20], [48, 470, 18], [20, 446, 13], [282, 476, 16], [286, 292, 11], [516, 296, 15], [520, 470, 19], [744, 470, 22], [746, 30, 15], [492, 26, 12], [250, 26, 10]];
const GAME: [number, number][] = [[60, 57], [60, 71.500], [75, 54], [67, 45], [52, 45], [45, 54], [38, 36], [60, 27], [82, 36]];
const clock = (t: number) => `${((Math.floor(t / 60) + 11) % 12) + 1}:${String(t % 60).padStart(2, "0")} PM`;
/** Players at practice: a loose group in their part of the field. The same slot always looks the same. */
const group = (k: number, part: number, parts: number): [number, number][] => Array.from({ length: 8 }, (_, i) => { const w = 106 / parts, a = Math.sin((k + 1) * 97.3 + i * 41.7) * 999, b = Math.sin((k + 3) * 31.1 + i * 77.9) * 999, x = 7 + part * w + ((i % 4) + .25 + (a - Math.floor(a)) * .5) * (w / 4); return [Math.round(x * 10) / 10, Math.round((12 + Math.floor(i / 4) * 36 + (b - Math.floor(b)) * 18) * 10) / 10]; });

/** One evening in a town's park. The visitor moves the hour, and chooses what the shares follow. */
export function Hero({ demo: d }: { demo: Demo }) {
  const [t, setT] = useState(1080), [k, setK] = useState(0), plan = d.plans[k], now = plan.slots.map((s, i) => ({ ...s, i })).filter((s) => s.from <= t && t < s.to);
  const night = Math.min(1, Math.max(0, (t - (d.dark - 75)) / 75)), on = [...new Set(now.map((s) => s.f))], say = d.fields.map((f, i) => { const who = [...new Set(now.filter((s) => s.f === i).map((s) => d.leagues[s.l]))]; return `${f.name}: ${who.join(" and ") || (t >= d.dark && !f.lights ? "dark" : "free")}`; }).join(". ");
  return (
    <div className="park">
      <div className="park-map">
        <svg viewBox="0 0 760 490" role="img" aria-label={`A park from above on a Monday at ${clock(t)}. ${say}.`}>
          <defs><filter id="soft"><feGaussianBlur stdDeviation="16" /></filter><mask id="lit"><rect width="760" height="490" fill="#fff" /><g filter="url(#soft)">{AT.map(([x, y, r, s], i) => d.fields[i].lights && <rect key={i} x="-4" y="-3" width="128" height="86" rx="20" transform={`translate(${x} ${y}) rotate(${r} 60 40) scale(${s})`} />)}</g></mask>
            <pattern id="mow" width="20" height="80" patternUnits="userSpaceOnUse"><path d="M0 0h20v80H0z" fill="#17603F" /><path d="M10 0h10v80H10z" fill="#1E7049" /></pattern></defs>
          <rect width="760" height="490" fill="#9CC48D" /><path d="M-20 254C150 216 250 276 400 244S640 214 785 268" stroke="#6FB4D6" strokeWidth="24" fill="none" /><path d="M-20 254C150 216 250 276 400 244S640 214 785 268" stroke="#A7D8EC" strokeWidth="5" fill="none" strokeDasharray="60 46" /><path d="M250 -5C262 90 214 190 262 262S296 420 276 500" stroke="#EADFC4" strokeWidth="11" fill="none" /><path d="M243 246l38-4" stroke="#8A5A33" strokeWidth="20" />
          {AT.map(([x, y, r, s], i) => { const ball = BALL.includes(i); return (
            <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 60 40)`}>
              {ball ? <path d="M60 79L14 33A64 64 0 0 1 106 33Z" fill="url(#mow)" /> : <rect width="120" height="80" fill="url(#mow)" />}
              <g fill="none" stroke="#FAFCF7" strokeWidth="1.500">{ball && clay}{linesOf(ball ? "baseball" : "soccer")}</g>
              {now.filter((n) => n.f === i).map((n) => <g key={n.i} className="crew" fill={VEST[n.l][0]} stroke="#fff" strokeWidth=".7">{(ball ? GAME : group(n.i, n.part, 2)).map(([a, b], j) => <circle key={j} cx={a} cy={b} r="2.700" />)}</g>)}
            </g>); })}
          {TREES.map(([x, y, r], i) => <g key={i}><circle cx={x + 4} cy={y + 5} r={r} fill="#14281C" fillOpacity=".25" /><circle cx={x} cy={y} r={r} fill={i % 3 ? "#3C7F45" : "#2F6B3B"} /><circle cx={x - r * .3} cy={y - r * .3} r={r * .45} fill="#66A35C" /></g>)}
          <rect className="night" width="760" height="490" fill="#081527" opacity={night * .8} mask="url(#lit)" />
          {AT.map(([x, y, r, s], i) => d.fields[i].lights && <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 60 40)`}>{(BALL.includes(i) ? [[11, 34], [109, 34], [36, 60], [84, 60]] : [[0, 0], [120, 0], [0, 80], [120, 80]]).map(([a, b], j) => <circle key={j} cx={a} cy={b} r={night > .4 ? 3 : 2} fill={night > .4 ? "#FFF3B0" : "#E8EDE4"} stroke="#14281C" strokeWidth=".8" />)}</g>)}
          {AT.map(([x, y, , s], i) => { const here = now.filter((n) => n.f === i), one = here.length === 2 && here[0].l === here[1].l ? here.slice(0, 1) : here, ball = BALL.includes(i); return <g key={i}>{one.map((n) => { const name = d.leagues[n.l], w = name.length * 10.500 + 18, cx = x + s * (ball || one.length === 1 ? 60 : n.part ? 91 : 29), cy = y + s * (ball ? 90 : 41); return <g key={n.i} className="tag"><rect x={cx - w / 2} y={cy - 14} width={w} height="28" rx="4" fill={VEST[n.l][0]} stroke="#FAFCF7" strokeWidth="2" /><text x={cx} y={cy + 7} textAnchor="middle" fill={VEST[n.l][1]}>{name}</text></g>; })}{!on.includes(i) && t >= d.dark && !d.fields[i].lights && <text x={x + s * 60} y={y + s * 46} textAnchor="middle" fill="#DCE8F7">No lights</text>}</g>; })}
        </svg>
      </div>
      <div className="park-side">
        <label className="hour"><span>Monday <b>{clock(t)}</b></span><input type="range" min={960} max={1245} step={15} value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={clock(t)} /></label>
        <fieldset className="follow"><legend>Hours follow</legend><div>{d.plans.map((p, i) => <button key={p.by} type="button" aria-pressed={i === k} onClick={() => setK(i)}>{TEXT[p.by]}</button>)}</div></fieldset>
        <ul className="bars" aria-label="Field hours a week for each league">{d.leagues.map((n, i) => { const h = plan.hours[i]; return <li key={n}><span>{n}</span><span><b>{h.given}</b> of {h.asked} hours</span><i style={{ width: `${(h.asked / 84) * 100}%` }}><i style={{ width: `${(h.given / h.asked) * 100}%`, background: VEST[i][0] }} /></i></li>; })}</ul>
        <p className="park-note">{k === 0 ? "Riverbend is the largest club, but most of its players live elsewhere." : k === 1 ? "Riverbend has the most players, so now it leads." : "Every league weighs the same, whatever its size."}</p>
      </div>
    </div>
  );
}
