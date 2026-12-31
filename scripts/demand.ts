/** Draws docs/demand.svg from our own estimates. None of these shares was measured. */
import { writeFileSync } from "node:fs";
const REACH = 2500, FIXED = 1.2, CHOSEN = 79, left = (p: number) => p - (p * 0.029 + 0.3) - FIXED;
const points = [[39, 0.05], [79, 0.036], [149, 0.017], [249, 0.008], [399, 0.003]].map(([price, share]) => { const buyers = Math.round(REACH * share); return { price, buyers, income: buyers * price, left: Math.round(buyers * left(price)) }; }), cost = CHOSEN - left(CHOSEN);
console.table(points); console.log("cost to serve at the chosen price", cost.toFixed(2));
const X = (n: number) => 70 + (n / 150) * 500, Y = (p: number) => 330 - (p / 420) * 280;
writeFileSync(new URL("../docs/demand.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" font-family="Arial, sans-serif" font-size="13" fill="#14281C" role="img" aria-label="Estimated departments that buy at five monthly prices, with the cost to serve one">
<rect width="640" height="400" fill="#fff"/><text x="70" y="26" font-size="16" font-weight="700">Our estimate: departments that buy at five monthly prices (not measured)</text>
${[0, 100, 200, 300, 400].map((p) => `<path d="M70 ${Y(p)}H570" stroke="#B9CDB6"/><text x="60" y="${Y(p) + 4}" text-anchor="end">$${p}</text>`).join("")}
${[0, 50, 100, 150].map((n) => `<text x="${X(n)}" y="350" text-anchor="middle">${n}</text>`).join("")}
<text x="320" y="376" text-anchor="middle">Paying departments</text>
<path d="M70 ${Y(cost)}H570" stroke="#A81D2B" stroke-width="3"/><text x="570" y="${Y(cost) - 7}" text-anchor="end" fill="#A81D2B">Cost to serve one department, about $${cost.toFixed(2)}</text>
<polyline points="${points.map((p) => `${X(p.buyers)},${Y(p.price)}`).join(" ")}" fill="none" stroke="#17603F" stroke-width="3"/>
${points.map((p) => `<circle cx="${X(p.buyers)}" cy="${Y(p.price)}" r="${p.price === CHOSEN ? 8 : 5}" fill="${p.price === CHOSEN ? "#FFD23F" : "#17603F"}" stroke="#14281C"/><text x="${X(p.buyers) + 12}" y="${Y(p.price) - 9}">$${p.price}: ${p.buyers}</text>`).join("")}
</svg>
`);
