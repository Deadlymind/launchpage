// Pages that people make in one design and look for in the other. Runs with both designs behind the real web server.
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import JSZip from "jszip";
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

test("what is hidden on a page stays out of the folder that goes online, in the classic design as well", async ({ page }) => {
  const faults = listen(page);
  await writeThere(page, "construction", "Corner bakery", "Bread from nine on Friday");
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  await page.getByLabel("Footer text", { exact: true }).fill("Only for us: call Anna on 555-0143");
  await page.getByRole("switch", { name: "Show footer", exact: true }).click();
  await expect(page.getByLabel("Footer text", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: /^Download ZIP/ }).click()]);
  const zip = await JSZip.loadAsync(readFileSync(await download.path()));
  const files = await Promise.all(Object.values(zip.files).filter((one) => !one.dir).map(async (one) => ({ name: one.name, words: await one.async("string") })));
  const names = files.map(({ name }) => name);
  for (const name of ["website/index.html", "website/assets/css/styles.css", "website/robots.txt"]) expect(names).toContain(name);
  // Beside the folder lie the instructions, which name it, and the project, which holds everything.
  expect(names.filter((name) => !name.startsWith("website/")).sort()).toEqual(["README.md", "launchpage-project.json"]);
  expect(files.find(({ name }) => name === "README.md")?.words).toContain("Upload **the contents of the folder `website`**");
  expect(files.find(({ name }) => name === "website/index.html")?.words).toContain("Bread from nine on Friday");
  expect(files.filter(({ words }) => words.includes("555-0143")).map(({ name }) => name)).toEqual(["launchpage-project.json"]);
  expect(faults).toEqual([]);
});

const PHONE = "Phone of Anna";
/** A small photo as a phone makes it: 300 by 200, stored lying on its side, with a note that says so and names the phone. */
async function photoOf(page: Page): Promise<Buffer> {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 200;
    const pen = canvas.getContext("2d");
    for (let i = 0; pen && i < 60; i += 1) {
      pen.fillStyle = `hsl(${i * 6} 60% 50%)`;
      pen.fillRect(i * 5, 0, 5, 200);
    }
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
  });
  const name = Buffer.from(`${PHONE}\0`, "latin1");
  const fields = [0, 0, 0, 8, 0, 2, 0x01, 0x0f, 0, 2, 0, 0, 0, name.length, 0, 0, 0, 38, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
  const note = Buffer.concat([Buffer.from("Exif\0\0MM\0*", "latin1"), Buffer.from(fields), name]);
  const plain = Buffer.from(data, "base64");
  return Buffer.concat([plain.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, note.length + 2]), note, plain.subarray(2)]);
}
/** A file and all the pictures that are packed inside it. */
const opened = (file: Buffer): Buffer[] => [file, ...[...file.toString("latin1").matchAll(/base64,([A-Za-z0-9+/=]+)/g)].map(([, data]) => Buffer.from(data, "base64"))];
/** The photos in a file that goes to others, as large as they are shown. None of them may name the phone. */
async function shownIn(page: Page, file: Buffer): Promise<number[][]> {
  const parts = opened(file);
  expect(parts.filter((part) => part.includes(PHONE))).toHaveLength(0);
  const photos = parts.filter((part) => part.subarray(0, 3).toString("hex") === "ffd8ff").map((part) => part.toString("base64"));
  return page.evaluate((all) => Promise.all(all.map(async (one) => {
    const image = new Image();
    image.src = `data:image/jpeg;base64,${one}`;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  })), photos);
}

test("a photo leaves the name of the phone behind in both designs, also one that was stored by an earlier version", async ({ page }) => {
  const faults = listen(page);
  await writeThere(page, "construction", "Corner bakery", "Bread from nine on Friday");
  const photo = await photoOf(page);
  await page.locator('input[type="file"][accept*="svg"]').first().setInputFiles({ name: "porch.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByLabel("Logo height")).toBeVisible();
  const logo = async () => {
    const pages = Object.entries(await theirs(page)).filter(([name]) => name.startsWith("local launchpage:project:"));
    return pages.map(([, raw]) => (JSON.parse(raw) as { brand: { logo: { dataUrl: string } | null } }).brand.logo?.dataUrl ?? "").find(Boolean) ?? "";
  };
  await expect.poll(logo).toContain("data:image/jpeg;base64,");
  const clean = await logo();
  expect(await shownIn(page, Buffer.from(clean))).toEqual([[200, 300]]);

  // Pages of earlier versions hold the photo as it came. The builder stores its page when it is left, so this is done elsewhere.
  await open(page, "/privacy/", "classic");
  await page.evaluate(([now, before]) => {
    for (const key of Object.keys(localStorage)) if (key.startsWith("launchpage:project:")) localStorage.setItem(key, (localStorage.getItem(key) ?? "").replace(now, before));
  }, [clean, `data:image/jpeg;base64,${photo.toString("base64")}`]);
  expect(opened(Buffer.from(await logo())).some((part) => part.includes(PHONE))).toBe(true);

  const save = async (act: () => Promise<void>): Promise<Buffer> => {
    const [download] = await Promise.all([page.waitForEvent("download"), act()]);
    return readFileSync(await download.path());
  };
  /** The photos in every file of a ZIP. */
  const inZip = async (bytes: Buffer) => {
    const zip = await JSZip.loadAsync(bytes);
    const found: Record<string, number[][]> = {};
    for (const one of Object.values(zip.files)) if (!one.dir) found[one.name] = await shownIn(page, await one.async("nodebuffer"));
    return Object.fromEntries(Object.entries(found).filter(([, photos]) => photos.length > 0));
  };
  await open(page, "/builder/", "classic");
  await expect(headlineThere(page)).toHaveValue("Bread from nine on Friday");
  const exported = (name: RegExp) => save(async () => {
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByRole("menuitem", { name }).click();
  });
  expect(await inZip(await exported(/^Download ZIP/))).toEqual({ "website/assets/images/logo.jpg": [[200, 300]], "launchpage-project.json": [[200, 300]] });
  expect(await shownIn(page, await exported(/^Download single HTML/))).toEqual([[200, 300]]);

  await open(page, "/builder/", "new");
  await shows(page, "Bread from nine on Friday");
  expect(Object.values(await inZip(await save(() => page.keyboard.press("Control+s"))))).toEqual([[[200, 300]], [[200, 300]]]);
  expect(faults).toEqual([]);
});
