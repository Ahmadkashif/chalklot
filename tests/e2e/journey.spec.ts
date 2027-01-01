import { expect, test } from "@playwright/test";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

test("from sign-up to letters, an appeal, a rain day and games", async ({ page, browser }) => {
  test.setTimeout(180_000); page.setDefaultTimeout(15_000);
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const dialog = page.getByRole("dialog"), go = async (name: string) => { await openMenu(page); await page.getByRole("navigation").getByRole("link", { name, exact: true }).click(); };
  const north = newEmail("north"), south = newEmail("south");
  await signUp(page, "Dana", "Cedar Falls Recreation"); await checkPage(page);

  await page.getByRole("link", { name: "Add your first field" }).click(); await expect(dialog).toBeVisible(); await checkPage(page);
  await dialog.getByLabel(/^Name/).fill("Harlan 1"); await dialog.getByLabel("Teams that can practice side by side").fill("2"); await dialog.getByLabel("It has lights").check(); await dialog.getByRole("button", { name: "Add this field" }).click();
  await expect(page.getByRole("heading", { name: "Harlan 1" })).toBeVisible();
  await page.getByRole("button", { name: "Paste a list" }).click(); await dialog.getByLabel("One field on each line").fill("Creek 1, soccer / lacrosse, full, no lights\nThe pond\n"); await expect(dialog.getByText("We could not read these lines")).toBeVisible(); await checkPage(page); await dialog.getByRole("button", { name: "Add 1 field" }).click();
  await expect(page.getByRole("heading", { name: "Creek 1" })).toBeVisible();

  await go("Leagues"); await page.getByRole("button", { name: "Paste a list" }).click();
  await dialog.getByLabel("One league on each line").fill(`North Soccer, 300, 280, ${north}, Ana Ruiz\nSouth Soccer, 100, 40, ${south}, Bo Lee`); await dialog.getByLabel("Group for the lines that name none").selectOption(""); await checkPage(page); await dialog.getByRole("button", { name: "Add 2 leagues" }).click(); await expect(page.getByRole("heading", { name: "South Soccer" })).toBeVisible();

  await go("Seasons"); await page.getByRole("link", { name: "Start a season" }).last().click();
  await page.getByLabel("Name").first().fill("Spring"); await checkPage(page); await page.getByRole("button", { name: "Start this season" }).click(); await page.waitForURL("**/requests");
  const season = page.url().replace("/requests", "");
  await page.getByRole("button", { name: "Email the 2 still to answer" }).click(); await expect(page.getByText("2 emails sent.")).toBeVisible();
  for (const l of ["North Soccer", "South Soccer"]) { await page.getByLabel(`Group for ${l}`).selectOption({ index: 2 }); await expect(page.getByLabel(`Group for ${l}`)).toHaveCount(0); }

  // A league asks on its own page, without an account.
  const other = await browser.newContext({ viewport: page.viewportSize() }), league = await other.newPage(), link = linkIn(lastMail(north));
  expect((await league.goto(link))!.headers()["x-robots-tag"]).toContain("noindex"); await checkPage(league); await quietLink(league.request, link);
  await league.getByLabel("What is it for?").fill("U10 practice"); await league.getByLabel("Teams").fill("12"); await league.getByLabel("Practices a week for each team").fill("2");
  await league.getByRole("button", { name: "Add another request" }).click(); await league.getByLabel("What is it for?").last().fill("Saturday games"); await league.getByLabel("Practice or games").last().selectOption("game"); await league.getByLabel("Teams").last().fill("4"); await league.getByLabel("Games a week").fill("2"); await league.getByLabel("Not before").last().selectOption({ label: "8 AM" });
  await league.getByLabel("Your name").fill("Ana Ruiz"); await league.getByRole("button", { name: /^Send/ }).click(); await expect(league.getByRole("heading", { name: "Your request is in" })).toBeVisible();

  // The other league is on the phone, so the department types it in.
  await page.reload(); await page.getByRole("button", { name: /^Enter it for them.*South/ }).click(); await dialog.getByLabel("What is it for?").fill("Team practice"); await dialog.getByLabel("Teams").fill("10"); await dialog.getByLabel("Practices a week for each team").fill("2"); await checkPage(page); await dialog.getByRole("button", { name: "Save the request" }).click();
  await expect(page.getByRole("heading", { name: "2 of 2 leagues have asked" })).toBeVisible();

  // The plan, a time moved by hand and taken back.
  await page.getByRole("link", { name: "Plan", exact: true }).click(); await page.getByRole("button", { name: "Make the plan" }).click(); await expect(page.getByRole("button", { name: "Plan again" })).toBeVisible(); await checkPage(page);
  await expect(page.getByText("0 broken rules")).toBeVisible();
  await page.locator("button.block").first().click(); await checkPage(page); await dialog.getByRole("button", { name: "Take it out" }).click(); await expect(dialog).toBeHidden(); await page.getByRole("button", { name: /^Undo/ }).click(); await expect(page.locator("button.block").first()).toBeVisible();

  await page.getByRole("link", { name: "Approve and send" }).click(); await page.getByRole("button", { name: "Approve as Dana" }).click(); await expect(page.getByRole("heading", { name: "Approved. Now send the letters" })).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Send 2 letters" }).click(); await expect(page.getByText("2 letters sent.")).toBeVisible();
  const paper = await page.request.get(`${season.replace("/app/", "/api/")}/file?as=letters`); expect(paper.headers()["content-type"]).toContain("pdf");

  // One league accepts, the other appeals and gets an answer.
  await league.goto(linkIn(lastMail(north))); await expect(league.getByRole("heading", { name: "Do you accept?" })).toBeVisible(); await checkPage(league); await league.getByRole("button", { name: "Accept these fields" }).click(); await expect(league.getByRole("heading", { name: "You accepted this" })).toBeVisible();
  const second = await other.newPage(); await second.goto(linkIn(lastMail(south))); await expect(second.getByText("North Soccer")).toHaveCount(await second.getByText("Taken by North Soccer").count());
  await second.getByRole("button", { name: "We appeal" }).click(); await second.getByLabel("What is wrong, and what would help?").fill("Our U8 teams need one more early time."); await second.getByRole("button", { name: "Send the appeal" }).click(); await expect(second.getByRole("heading", { name: "You appealed" })).toBeVisible();
  await page.reload(); await page.getByLabel("Your answer to Bo Lee").fill("Creek 1 is free on Friday at 4 PM. Is that good?"); await page.getByRole("button", { name: "Send the answer" }).click(); await expect(page.getByText("Appeal, answered")).toBeVisible(); expect(lastMail(south)).toContain("Friday at 4 PM");

  // The league builds its games in its own times.
  await league.getByLabel("One team on each line").fill("U10:\nOtters, Ana Ruiz\nComets, Bo Lee\nFoxes\nHerons"); await league.getByLabel("Games for each team").fill("6"); await league.getByRole("button", { name: "Make the games" }).click(); await expect(league.getByText("12 games for 4 teams, 12 with a time.")).toBeVisible(); await checkPage(league);

  // Rain on the first Saturday, and the leagues hear about it.
  await page.getByRole("link", { name: "Rain days" }).click(); const first = page.getByLabel("Day", { exact: true }); let day = await first.inputValue(); while (new Date(day).getUTCDay() !== 6) day = new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
  await page.getByRole("button", { name: "All fields" }).click(); await page.getByLabel("First day").fill(day); await page.getByLabel("Last day").fill(day); await page.getByRole("button", { name: "Close 2 fields" }).click(); await page.getByRole("button", { name: /^Find new places for/ }).click(); await expect(page.getByText(/^Moved from/).first()).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: /^Email the leagues/ }).click(); await expect(page.getByText(/told by email/)).toBeVisible(); expect(lastMail(north)).toContain("Rain");

  // The link can be switched off.
  await page.goto(`${season}/requests`); await page.getByRole("button", { name: /^Their link.*North/ }).click(); await checkPage(page); await dialog.getByRole("button", { name: "Switch off" }).click(); await expect(dialog.getByRole("button", { name: "Make a link" })).toBeVisible(); expect((await league.goto(link))!.status()).toBe(404);
  await other.close(); expect(errors).toEqual([]);
});

test("invite, reset, history, export and delete", async ({ page, browser }) => {
  const email = await signUp(page, "Dana", "Cedar Falls Recreation"), guest = newEmail("guest");
  await page.goto("/app/settings"); await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage(); await theirs.goto(linkIn(lastMail(guest))); await expect(theirs.getByRole("heading", { name: "Join Cedar Falls Recreation" })).toBeVisible(); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await theirs.getByRole("button", { name: "Create account and join" }).click(); await theirs.waitForURL("**/app"); await theirs.goto("/app/settings"); await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await other.close();
  await openMenu(page); await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/"); await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1"); await signIn(page, email, "a brand new password");
  await page.goto("/app/history"); await expect(page.getByText(guest).first()).toBeVisible();
  await page.goto("/app/settings");
  // The zone came from the browser when the workspace was made.
  const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: /^Delete/ }).last().click(); await page.getByRole("button", { name: /^Yes, delete/ }).click(); await page.waitForURL("**/welcome");
});

test("the sample town fills every screen", async ({ page }) => {
  await page.goto("/"); await page.getByRole("button", { name: "Open the sample town" }).first().click(); await page.waitForURL("**/app"); await expect(page.getByText("This is a made-up town.")).toBeVisible(); await checkPage(page);
  const { seasons } = await (await page.request.get("/api/seasons")).json(); expect(seasons.length).toBeGreaterThan(1);
  for (const s of seasons) for (const tab of ["", "/requests", "/rules", "/answers", "/days"]) { await page.goto(`/app/seasons/${s.id}${tab}`); await checkPage(page); }
  for (const path of ["fields", "leagues", "history", "settings", "account", "seasons/new"]) { await page.goto(`/app/${path}`); await expect(page.locator("main h1")).toBeVisible(); await checkPage(page); }
});

test("the park on the home page answers to the hour and the rule", async ({ page }) => {
  await page.goto("/"); const park = page.getByRole("img", { name: /A park from above/ }), hours = page.getByRole("list", { name: "Field hours a week for each league" }), before = await hours.innerText();
  await page.getByRole("slider").fill("1200"); await expect(park).toHaveAccessibleName(/8:00 PM.*Creek 1: dark/);
  await page.getByRole("button", { name: "Equal parts" }).click(); expect(await hours.innerText()).not.toBe(before); await checkPage(page);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/"); const button = page.getByRole("button", { name: "Menu", exact: true }), nav = page.getByRole("navigation", { name: "Main" }), link = nav.getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden(); expect((await page.locator("header").first().boundingBox())!.height).toBeLessThan(80); await expect(page.getByRole("link", { name: "Plan your season" }).first()).toBeInViewport();
  await button.click(); await checkPage(page); await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused(); await button.click(); await link.click(); await page.waitForURL("**/pricing");
});

test("every public page is accessible and fits, and the contact form saves", async ({ page }) => {
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page", "/s/AAAAAAAAAAAAAAAAAAAAAA", "/contact"]) { await page.goto(path); await checkPage(page); }
  await page.getByLabel("Your name").fill("Sam"); await page.getByLabel("Email").fill("sam@example.com"); await page.getByLabel("Message").fill("Hello there"); await page.getByRole("button", { name: "Send message" }).click(); await expect(page.getByText("Your message is saved")).toBeVisible();
  await page.goto("/sign-in"); await page.getByLabel("Email").fill("nobody@example.com"); await page.getByLabel("Password").fill("not the password"); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});
