// Pages that people make in one design and look for in the other. Runs with both designs behind the real web server.
import { expect, type Page, test } from "@playwright/test";
import { listen, open, press, stored } from "./both/steps";
import { png } from "./samples";

/** What the classic design has stored, letter by letter. */
const theirs = async (page: Page) => Object.fromEntries(Object.entries(await stored(page)).filter(([name]) => name.startsWith("local launchpage:")));

// The classic design. It stores a page a moment after the last key, and again when it is left.
const headlineThere = (page: Page) => page.getByLabel("Headline", { exact: true });
async function writeThere(page: Page, template: string, name: string, headline: string): Promise<void> {
  await open(page, `/builder/?template=${template}`, "classic");
  await page.getByRole("textbox", { name: "Project name" }).fill(name);
  await headlineThere(page).fill(headline);
}

// The new design.
const headline = (page: Page) => page.frameLocator(".stage iframe").locator(".lp-headline");
const shows = (page: Page, words: string) => expect(headline(page)).toHaveText(new RegExp(`^\\s*${words}\\s*$`, "i"));
const kept = (page: Page) => expect(page.locator(".bar-state")).toHaveText("Saved");
/** Opens the list of pages, and says what is on it. */
async function list(page: Page): Promise<string[]> {
  await page.locator(".bar").getByRole("button", { name: "Your projects" }).click();
  await expect(page.locator(".page-list h3").first()).toBeVisible();
  return page.locator(".page-list h3").allInnerTexts();
}

test("a page goes on in the new design, and stays as it was in the classic one", async ({ page }) => {
  const faults = listen(page);
  await writeThere(page, "construction", "Corner bakery", "Bread from nine on Friday");
  await page.locator('input[type="file"][accept*="svg"]').first().setInputFiles(png(240, 80));
  await expect(page.getByLabel("Logo height")).toBeVisible();
  // At once: the last letters have to be kept on the way out.
  await press(page, "classic");
  await shows(page, "Bread from nine on Friday");
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue("Corner bakery");
  const logo = page.frameLocator(".stage iframe").locator(".lp-header img");
  await expect.poll(() => logo.evaluate((one: HTMLImageElement) => one.naturalWidth)).toBe(240);

  const before = await theirs(page);
  expect(Object.keys(before).length).toBeGreaterThan(2);
  await page.getByLabel("Headline", { exact: true }).fill("Bread from ten on Friday");
  await kept(page);
  expect(await theirs(page)).toEqual(before);

  // Over there it is still the page of before. When it is changed there as well, both versions stay.
  await press(page, "new");
  await expect(headlineThere(page)).toHaveValue("Bread from nine on Friday");
  await headlineThere(page).fill("Bread from noon on Friday");
  await press(page, "classic");
  await shows(page, "Bread from noon on Friday");
  await expect(page.getByText("This page was also changed here.")).toBeVisible();
  expect(await list(page)).toEqual(["Corner bakery", "Corner bakery"]);
  await page.locator(".page-list li:not([data-open]) .page-open").click();
  await shows(page, "Bread from ten on Friday");
  await page.reload();
  await shows(page, "Bread from ten on Friday");
  expect(faults).toEqual([]);
});

test("whoever has only looked at the classic builder finds nothing of it among the pages here", async ({ page }) => {
  const faults = listen(page);
  await page.goto("/builder/");
  await expect(page.getByRole("dialog", { name: "Pick a template to start" })).toBeVisible();
  // The classic design stores the sample it opens with by itself.
  await expect.poll(async () => Object.keys(await theirs(page)).length).toBeGreaterThan(2);
  const before = await theirs(page);
  // The button is within reach, although the window with the templates lies over the page.
  await press(page, "classic");
  await expect(page.locator(".bar-state")).toHaveText("Example");
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue("Nightbus");
  await page.locator(".bar").getByRole("button", { name: "Your projects" }).click();
  await expect(page.getByText("No page has been changed yet.")).toBeVisible();
  expect(await theirs(page)).toEqual(before);
  expect(faults).toEqual([]);
});

test("going back and forth brings every page once, in any language", async ({ page }) => {
  const faults = listen(page);
  await writeThere(page, "minimalist", "Umbrellas", "Rain at last");
  await open(page, "/builder/", "new");
  await shows(page, "Rain at last");
  expect(await list(page)).toEqual(["Umbrellas"]);

  // The classic design stores the page again on every visit, with its samples in the language of the moment.
  await open(page, "/builder/", "classic");
  await page.locator("select[data-language]").selectOption("de");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect.poll(async () => (await theirs(page))["local launchpage:projects"]).toContain("Umbrellas");
  await open(page, "/builder/", "new");
  await shows(page, "Rain at last");
  await page.locator("select[data-language]").selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await list(page)).toEqual(["Umbrellas"]);

  // A page that only the classic design has changed follows. A second one comes along beside it.
  await open(page, "/builder/", "classic");
  await headlineThere(page).fill("Sun after all");
  await writeThere(page, "status", "Lighthouse", "The lamp is being changed");
  await open(page, "/builder/", "new");
  await shows(page, "The lamp is being changed");
  await expect(page.getByText("Umbrellas from the classic design is here now")).toBeVisible();
  expect((await list(page)).sort()).toEqual(["Lighthouse", "Umbrellas"]);
  await page.getByRole("button", { name: "Open Umbrellas" }).click();
  await shows(page, "Sun after all");
  expect(faults).toEqual([]);
});

test("clearing the saved work clears it in both designs, and says so first", async ({ page }) => {
  const faults = listen(page);
  await writeThere(page, "luxury", "Watchmaker", "Late, but on time");
  await open(page, "/privacy/", "new");
  await expect(page.getByText("1 page saved in the classic design")).toBeVisible();
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByText("This deletes all of them for good, in both designs.")).toBeVisible();
  expect(Object.keys(await theirs(page)).length).toBeGreaterThan(2);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("Nothing yet.")).toBeVisible();
  expect(await theirs(page)).toEqual({});
  await open(page, "/builder/", "classic");
  await expect(page.getByRole("dialog", { name: "Pick a template to start" })).toBeVisible();
  expect(faults).toEqual([]);
});
