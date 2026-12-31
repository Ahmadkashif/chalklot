// Takes the pictures on the website, in docs/screenshots and for sharing, from a running server with a fresh DATA_DIR.
// Usage: npm run build && npm start, then: npm run pictures (needs pdftoppm). Run it twice, with a new start in between, so that the home page shows the new pictures.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

const base = process.env.APP_URL ?? "http://127.0.0.1:5227", docs = "docs/screenshots";
mkdirSync("public/shots", { recursive: true }); mkdirSync(docs, { recursive: true });
const icon = readFileSync("brand/symbol.svg");
for (const n of [192, 512]) await sharp(icon, { density: 1200 }).resize(n, n).png().toFile(`public/icon-${n}.png`);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
const laptop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 }), phone = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
const web = (png: Buffer, name: string, width = 1400) => sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`public/shots/${name}.webp`);
const shot = async (page: Page, name: string, site: string | null = null, full = true) => {
  if (full) await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  await page.waitForTimeout(400); const png = await page.screenshot({ fullPage: full, path: `${docs}/${name}.png` }); if (site) await web(await page.screenshot(), site);
};
const sample = async (page: Page) => { await page.goto(base); await page.getByRole("button", { name: "Open the sample town" }).first().click(); await page.waitForURL("**/app"); };

const l = await laptop.newPage(), p = await phone.newPage();
await l.goto(base); await shot(l, "home-first-laptop", null, false); await shot(l, "home-laptop");
await sample(l);
type Line = { id: string; sent: boolean };
const { seasons } = (await (await l.request.get(`${base}/api/seasons`)).json()) as { seasons: Line[] }, now = seasons.find((s) => s.sent)!.id, next = seasons.find((s) => !s.sent)!.id, { view: v } = await (await l.request.get(`${base}/api/seasons/${now}`)).json();
await shot(l, "seasons-laptop");
const pages: [string, string, string | null][] = [["plan", `seasons/${now}`, "plan"], ["requests", `seasons/${next}/requests`, "requests"], ["rules", `seasons/${next}/rules`, "rules"], ["answers", `seasons/${now}/answers`, "answers"], ["approve", `seasons/${next}/answers`, null], ["fields", "fields", "fields"], ["leagues", "leagues", null], ["letter", `leagues/${v.entries.find((e: { games: unknown }) => e.games).id}`, null], ["history", "history", null], ["department", "settings", null], ["new", "seasons/new", null]];
for (const [name, path, site] of pages) { await l.goto(`${base}/app/${path}`); await shot(l, `${name}-laptop`, site); }
const rain = async (page: Page) => { await page.goto(`${base}/app/seasons/${now}/days`); const wet = v.doc.shut.toSorted((a: { from: string }, b: { from: string }) => a.from.localeCompare(b.from))[0]; await page.getByLabel("Day", { exact: true }).fill(wet.from); };
await rain(l); await shot(l, "rain-laptop"); await l.locator(".shut-list").last().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().bottom + scrollY - innerHeight + 24)); await l.waitForTimeout(300); await web(await l.screenshot(), "rain");
for (const as of ["week", "letters"]) { writeFileSync(`${docs}/${as}.pdf`, await (await l.request.get(`${base}/api/seasons/${now}/file?as=${as}`)).body()); execFileSync("pdftoppm", ["-r", "110", "-png", `${docs}/${as}.pdf`, `${docs}/${as}`]); }
const letter = v.leagues.findIndex((x: { name: string }) => x.name === "Riverbend Soccer Club"), one = await (await l.request.get(`${base}/api/seasons/${now}/file?as=letters&league=${v.leagues[letter].id}`)).body();
writeFileSync(`${docs}/one.pdf`, one);
for (const n of [1, 2]) { execFileSync("pdftoppm", ["-r", "110", "-png", "-f", String(n), "-l", String(n), "-singlefile", `${docs}/one.pdf`, `${docs}/letter-page-${n}`]); await web(readFileSync(`${docs}/letter-page-${n}.png`), `letter-${n}`, 800); }
rmSync(`${docs}/one.pdf`);
for (const f of readdirSync(docs)) if (/^(week|letters)-0*([2-9]|\d\d+)\.png$/.test(f) && !/-0*[12]\.png$/.test(f)) rmSync(`${docs}/${f}`);
// The league's own page, opened with its link and without an account.
const entry = v.entries.find((e: { games: unknown }) => e.games).id, { link } = await (await l.request.post(`${base}/api/shares`, { data: { kind: "entry", id: entry, do: "make" }, headers: { origin: base } })).json();
await p.setViewportSize({ width: 390, height: 760 }); await p.goto(link.url); await shot(p, "league-phone"); await p.locator("#games").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 12)); await p.locator(".game-days").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(300); await web(await p.screenshot(), "league", 780); await p.setViewportSize({ width: 360, height: 740 });
for (const path of ["pricing", "how-it-works", "method", "help", "contact", "privacy", "terms", "sign-up"]) { await l.goto(`${base}/${path}`); await shot(l, `${path}-laptop`); }
await p.goto(base); await shot(p, "home-first-phone", null, false); await shot(p, "home-phone");
await sample(p); await shot(p, "seasons-phone"); const mine = ((await (await p.request.get(`${base}/api/seasons`)).json()) as { seasons: Line[] }).seasons, a = mine.find((s) => s.sent)!.id, b = mine.find((s) => !s.sent)!.id;
for (const [name, path] of [["plan", `seasons/${a}`], ["requests", `seasons/${b}/requests`], ["rules", `seasons/${b}/rules`], ["answers", `seasons/${a}/answers`], ["rain", `seasons/${a}/days`], ["fields", "fields"]]) { await p.goto(`${base}/app/${path}`); await shot(p, `${name}-phone`); }
for (const path of ["how-it-works", "pricing", "method", "help"]) { await p.goto(`${base}/${path}`); await shot(p, `${path}-phone`); }
const share = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage(); await share.goto(base); await share.waitForTimeout(500); await share.screenshot({ path: "public/share.png" });
await browser.close();
