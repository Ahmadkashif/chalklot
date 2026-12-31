// What stands on the paper, not only that the file opens.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, test } from "vitest";
import { signUp } from "./helpers";
import { sent } from "./make";
async function words(res: Response) {
  const doc = await getDocument({ data: new Uint8Array(await res.arrayBuffer()), verbosity: 0 }).promise, pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) pages.push((await (await doc.getPage(n)).getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join(" ").replace(/\s+/g, " ")); return pages;
}
test("the letters name each league, its times and its share, and nobody else's", async () => {
  const p = await signUp("Peña Parks"), t = await sent(p), base = `/api/seasons/${t.view.id}/file?as=`, field = new Map(t.view.fields.map((f: { id: string; name: string }) => [f.id, f.name]));
  for (const l of t.leagues) {
    const text = (await words(await p.get(`${base}letters&league=${l.id}`))).join(" "), mine = t.view.doc.slots.filter((s: { league: string }) => s.league === l.id); expect(text).toContain("Peña Parks"); expect(text).toContain(l.name);
    for (const s of mine) { expect(text).toContain(field.get(s.field)); expect(text).toContain(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][s.day]); }
    for (const other of t.leagues) if (other.id !== l.id) expect(text).not.toContain(other.name);
    expect(text).toContain("How your share was worked out"); expect(text).toMatch(/approved by/); expect(text).not.toMatch(/undefined|NaN|null|\[object/);
  }
  const week = (await words(await p.get(`${base}week`))).join(" "); for (const l of t.leagues) expect(week).toContain(l.name); expect(week).toContain("Hours a week for each league"); expect(week).not.toMatch(/undefined|NaN|null|\[object/);
});
