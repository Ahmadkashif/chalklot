import { pdf, type Person, upload } from "./helpers";
import { fieldOf, sent, town, wantOf } from "./make";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
let n = 0;
/** Every case adds its own town to the same workspace. */
const next = () => ({ name: `SECRET-A ${++n}`, south: `SECRET-A south ${n}`, fields: [fieldOf({ name: `SECRET-A field ${n}` })] });
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/fields/[id]": { make: async (p) => `/api/fields/${(await p.ok("POST", "/api/fields", { fields: [fieldOf({ name: "SECRET-A" })] })).fields[0].id}`, change: fieldOf({ name: "stolen" }) },
  "/api/leagues/[id]": { make: async (p) => `/api/leagues/${(await p.ok("POST", "/api/leagues", { leagues: [{ name: "SECRET-A" }] })).leagues[0].id}`, change: { name: "stolen" } },
  "/api/seasons/[id]": { make: async (p) => `/api/seasons/${(await town(p, next())).view.id}`, change: { base: 1, ask: "undo" } },
  "/api/seasons/[id]/entries": { make: async (p) => `/api/seasons/${(await town(p, next())).view.id}/entries`, change: { league: "x" } },
  "/api/seasons/[id]/free": { make: async (p) => { const v = (await sent(p, next())).view; return `/api/seasons/${v.id}/free?slot=${v.doc.slots[0].id}&date=${v.doc.from}`; } },
  "/api/seasons/[id]/file": { make: async (p) => `/api/seasons/${(await sent(p, next())).view.id}/file?as=slots` },
  "/api/entries/[id]": { make: async (p) => `/api/entries/${(await town(p, next())).a}`, change: { ask: "request", wants: [wantOf({ name: "stolen" })] } },
  "/api/entries/[id]/file": { make: async (p) => `/api/entries/${(await sent(p, next())).a}/file?as=csv` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
