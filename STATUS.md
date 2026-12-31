# Status

Chalklot (folder p27-fieldplan), 2026-12-31. Port 5227, tests 5327.

## Acceptance criteria

The criteria are in `docs/PRODUCT.md`. "Journey" is `tests/e2e/journey.spec.ts`, run at 360 px and 1280 px.

| # | Criterion, in short | Proof |
|---|---|---|
| 1 | Fields and leagues typed or pasted, requests typed by league or department, all of it can be corrected | `tests/unit/paste.test.ts`; journey |
| 2 | No clash, no closed or dark field, no wrong sport | `tests/engine/engine.test.ts`: 300 made-up towns through a checker that knows nothing of the planner; `tests/unit/choices.test.ts` for each sport |
| 3 | Shares follow the policy, and the city's worked example comes out as printed | `tests/engine/engine.test.ts`; `tests/unit/choices.test.ts` for each policy we offer |
| 4 | Nobody above the limit, unused share goes to the others in order | `tests/engine/engine.test.ts`; `tests/unit/choices.test.ts` |
| 5 | On a real season, at least as many hours as first come, first served, and more for the group that is worst off | `npm run study`, numbers in the README |
| 6 | The reason for a no is true: take it away and the request fits | `tests/engine/engine.test.ts` |
| 7 | A time moved by hand is checked at once, locked ones stay | `tests/engine/engine.test.ts`, `tests/api/seasons.test.ts` |
| 8 | A named person approves, breaking the policy needs a written reason | `tests/api/seasons.test.ts`; journey |
| 9 | A league's link opens only its own page, ends, and can be switched off | `tests/api/share.test.ts`; journey |
| 10 | A closed field finds every time that is hit, and offers only free places | `tests/engine/engine.test.ts`, `tests/api/seasons.test.ts`; journey |
| 11 | Games: the right number for each team, nobody in two places, early starts shared | `tests/engine/engine.test.ts`; journey |
| 12 | Week and letters as PDF, spreadsheets, calendar files | `tests/api/seasons.test.ts`; `tests/api/paper.test.ts` reads the words in the PDFs |
| 13 | Departments can't see each other | `tests/api/isolation.test.ts` |

## Checks

All run on 2026-12-31 from a clean copy without `node_modules`, except Lighthouse and the walk.

- `npm test`: 24 engine tests and 102 unit and API tests pass.
- `npm run test:e2e`: 12 of 12 pass (6 journeys at two sizes, axe WCAG 2.1 AA, no page wider than the screen).
- `npm run typecheck` and `npm run build` pass. `npm audit` finds 0 known vulnerabilities.
- `docker compose up`: builds, becomes healthy, opens the home page and the sample, and makes the letters as a PDF.
- Lighthouse, performance on a phone: home 98, pricing 89, 84 and 100, method 86, 100 and 98. The page didn't change between runs. The low scores came from blocking time (640 ms against 90 ms on pricing) while the machine was busy with other work, so they should be measured once more on the real host. On a laptop all three got 100. Accessibility was 100 every time.
- Home page on a phone: 236 KB before pictures, 422 KB with the pictures a phone loads.
- Walked as a new Virginia department on a phone: sign-up, pasted fields and leagues, requests by link, plan, approve, send, an appeal and its answer, a rain day and its emails. Faults found and fixed: pasted leagues landed in no group and came last, shares counted free weekend hours that nobody wanted, letters offered times outside the hours asked for without saying so, "Find a place" listed one field over and over, and the last tab was cut off on a small phone.

## Known limits

- No department has used it for a real season yet. No city has checked our reading of its policy.
- The test on Washington, DC's permits uses requests that we made larger, and a policy that we chose.
- Three city policies to start from. Others are set by hand: groups in order, shares by residents, players or equal parts, a limit, and large and small leagues apart. A policy with points for each league can't be entered.
- Sacramento's document lists what counts but not in which order. The order is ours, and the screen says so.
- A request is the same every week of the season. Single dates are handled as closures and moves.
- A large city (80 fields, 40 leagues) takes about 2 to 15 seconds to plan, and the server does nothing else in that time.
- It doesn't decide if a wet field can be played on, take money for permits, check insurance or connect to a booking system.
- Players and residents are numbers that the department types in. Chalklot doesn't check rosters.
- Real email sending (SMTP) and Stripe payments are written but were not tried against the real services, because we have no keys.
- One server with one SQLite file. It does not spread over several servers. English only.

## The owner must supply

- A domain, and hosting with https and a disk that is backed up. chalklot.com and chalklot.app gave no answer to a name lookup, which does not prove that they are free.
- A trademark check on the name "Chalklot".
- A field coordinator to check our reading of the three policies in `src/engine/presets.ts`, and to read them again when they change.
- An SMTP account (`SMTP_URL`, `MAIL_FROM`) and an address for the contact page (`CONTACT_EMAIL`).
- Stripe keys and two prices, to take money, and a way to send yearly invoices. Until then the trial has no end.
- A lawyer's review of `privacy` and `terms` in `src/app/(site)/` (both are drafts and lack the company's name and address).
