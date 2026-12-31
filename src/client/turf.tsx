import type { ReactNode } from "react";
// A field from above, with the painted lines of each sport it takes. The first sport is white, the next yellow, then blue, as on shared turf.
const PAINT = ["#FAFCF7", "#FFD23F", "#9CC4FF"];
const soccer = <><rect x="7" y="6" width="106" height="68" /><path d="M60 6V74M7 24H23V56H7M7 32H13V48H7M113 24H97V56H113M113 32H107V48H113" /><circle cx="60" cy="40" r="11" /></>;
const football = <><rect x="7" y="13" width="106" height="54" /><path d="M18 13V67M102 13V67M28.5 13V67M39 13V67M49.5 13V67M60 13V67M70.5 13V67M81 13V67M91.5 13V67" /></>;
const lacrosse = <><rect x="7" y="9" width="106" height="62" /><path d="M39 9V71M81 9V71M20 26V54M100 26V54M60 9V71" /><circle cx="24" cy="40" r="5" /><circle cx="96" cy="40" r="5" /></>;
const plain = <><rect x="10" y="10" width="100" height="60" /><path d="M60 10V70M35 10V70M85 10V70" /></>;
const diamond = (big: boolean) => <><path d="M60 74L18 32M60 74L102 32" /><path d={big ? "M18 32A60 60 0 0 1 102 32" : "M27 41A47 47 0 0 1 93 41"} /></>;
export const clay = <g stroke="none"><path d="M60 75L38 53A31 31 0 0 1 82 53Z" fill="#C2703D" /><path d="M60 68L49 57L60 46L71 57Z" fill="#1E7049" /><path d="M60 70l1.6-1.6L60 66.800l-1.600 1.600ZM47.500 57l1.600-1.600 1.600 1.600-1.600 1.600ZM69.300 57l1.600-1.600 1.600 1.600-1.600 1.600ZM58.400 45.500l1.600-1.600 1.600 1.600-1.600 1.600Z" fill="#FAFCF7" /><circle cx="60" cy="57" r="2.200" fill="#C2703D" /></g>;
export const linesOf = (sport: string): ReactNode => { const s = sport.toLowerCase(); return s.includes("soccer") ? soccer : s.includes("football") ? football : s.includes("lacrosse") ? lacrosse : s.includes("baseball") ? diamond(true) : s.includes("softball") ? diamond(false) : plain; };
/** The grass and its lines, 120 wide and 80 high. */
export function Lines({ sports, dark = false }: { sports: string[]; dark?: boolean }) {
  const ball = sports.some((s) => /baseball|softball/i.test(s));
  return <g className="lines" data-dark={dark || undefined}><rect width="120" height="80" fill="#17603F" /><path d="M10 0v80M30 0v80M50 0v80M70 0v80M90 0v80M110 0v80" stroke="#1E7049" strokeWidth="10" fill="none" />{ball && clay}{sports.slice(0, 3).map((s, i) => <g key={s} stroke={PAINT[i]} strokeWidth={i ? 1 : 1.5} strokeOpacity={i ? .85 : 1} fill="none">{linesOf(s)}</g>)}{dark && <rect width="120" height="80" fill="#0B1D2B" fillOpacity=".72" stroke="none" />}</g>;
}
export const Turf = ({ sports, label }: { sports: string[]; label?: string }) => <svg className="turf" viewBox="0 0 120 80" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}><Lines sports={sports} /></svg>;
