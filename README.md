# Chalklot

Shares out a town's sports fields among its leagues by the town's own policy, and writes each league its times and the reasons. For parks and recreation departments in the United States. (Folder name: fieldplan.)

![The plan of one season](docs/screenshots/plan-laptop.png)

## What it does

1. Type or paste your fields: sports, size, lights, hours, closures, and how much play the grass can take.
2. Paste your leagues with their players, and how many live in town.
3. Each league gets a link to its own request form and needs no account. You can type a request in for them.
4. Start from the published policy of Santa Clarita, Sacramento or Las Vegas, or set your own groups, shares and limit.
5. Make the plan. All requests are looked at together, so an early email wins nothing. Move, lock or swap any time by hand. Clashes and broken rules show at once.
6. Approve it with your name and send the letters. Each has the times, the share, the reason for every request that did not fit, and how to appeal.
7. When it rains, close the fields. You see every practice and game that is lost, and which places are free.
8. A league builds its own game schedule in the times it was given, with referees and a calendar file.

Chalklot follows a policy and shows its work. The department decides who gets a field.

## Run it

Node 24 or newer.

```sh
npm install
npm run build && npm start     # http://127.0.0.1:5227
npm run seed                   # optional: an account with a sample town, prints the password
```

Or `docker compose up --build`. "Open the sample town" on the home page needs no account.

Settings are in `.env.example`. All are optional on your own computer. Without `SMTP_URL`, emails are kept: `npm run outbox`. In production set `APP_URL` with https.

## Tests

```sh
npm test                               # engine, unit and API tests
npx playwright install chromium        # once, or set PW_CHANNEL=chrome
npm run test:e2e                       # whole journeys at 360 px and 1280 px, with axe
npm run typecheck
```

## What we measured

Washington, DC publishes the field permits it issued for fall 2023. We read 65 groups, 76 fields and 645 weekly places from them. As it really was, 2,224 hours a week, everything fits however you do it. So we let every group ask for more, and compared three ways to give out the fields. The policy is ours: shares by players, nobody above half.

At 3,979 hours asked for, where the fields hold 2,996:

| How the fields are given out | Hours used a week | Groups under 75% of their share | Groups with nothing | Worst group gets |
|---|---|---|---|---|
| First come, first served (the simple way) | 2,660 | 20.7 of 65 | 11.3 | 1% of its share |
| Taking turns to pick, up to the share | 2,593 | 3 of 65 | 0 | 49% |
| **Chalklot** | 2,822 | 0 of 65 | 0 | 79% |

The first two rows are averages of 20 orders of arrival. The best of the 20 used 2,733 hours. At 4,448 hours asked for, the picture is the same: 2,670, 2,591 and 2,799 hours, and the worst group gets close to nothing, 57% and 80%.

What this does not show: the extra requests are made up from real ones, the city took no part, and a share is what our policy gives. No department has used Chalklot for a real season yet.

To run it again, make a CSV from the city's file with the columns group, activity, field, date, any, people, start, end (dates as `2023-09-05`, times in minutes after midnight), then `npm run study -- permits.csv`. The file names people and clubs, so it is not in this repository.

## How it is built

- `src/engine/`: shares, planner, checker, games and rain days. No framework. `check.ts` tests every plan and knows nothing of the planner.
- `src/client/`: the screens. `src/product/`: seasons, requests, letters, the PDFs. `src/server/` is the shared base: accounts, workspaces, plans, share links.
- One Node process and one SQLite file.

**How a share is made.** Groups are served in order. Inside a group everybody's hours grow together in proportion to residents, players or equal parts, until a league has what it asked for, reaches the limit, or has no more days and fields it can use. Hours nobody asked for are left out (`src/engine/shares.ts`, `reach.ts`).

**When a city changes its policy:** edit `src/engine/presets.ts` with the new link and date, and run `npm test`. Seasons that were started keep their rules.

`npm run backup` copies the database, files and secret into one folder, also while the app runs. To restore, stop the app and put them back in `DATA_DIR`. Keep the secret: leagues' links are worked out from it.

`npm run pictures` takes the pictures again from a running server.

More: `docs/PRODUCT.md`, `docs/MARKET.md`, `brand/BRAND.md`, `STATUS.md`, `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
