// The main journeys: from the wall of posters to a finished page on disk.
import { readFileSync } from "node:fs";
import { expect, type FrameLocator, type Page, test } from "@playwright/test";
import JSZip from "jszip";
import { png } from "./samples";
import { overflow, settle, shoot, sizes, watch } from "./site";

/** The page inside the workspace. */
const live = (page: Page): FrameLocator => page.frameLocator(".stage iframe");
const headline = (page: Page) => live(page).locator(".lp-headline");

async function open(page: Page, address = "/builder/"): Promise<void> {
  await page.goto(address);
  await settle(page);
  await expect(headline(page)).toBeVisible();
}
/** Waits until the work is on this device. */
const kept = (page: Page) => expect(page.locator(".bar-state")).toHaveText("Saved");

async function fileOf(page: Page, press: () => Promise<void>): Promise<{ name: string; bytes: Buffer }> {
  const [download] = await Promise.all([page.waitForEvent("download"), press()]);
  return { name: download.suggestedFilename(), bytes: readFileSync(await download.path()) };
}

test("a name typed on the wall goes into the builder, onto the page and into the file", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/");
  await settle(page);
  await page.getByLabel("What are you launching?").fill("Tea & Thunder");
  await page.getByRole("link", { name: "Edit this page" }).click();
  await expect(headline(page)).toContainText(/tea & thunder/i);
  await kept(page);
  expect(new URL(page.url()).search).toBe("");
  await shoot(page, "builder.from-the-wall");

  const { name, bytes } = await fileOf(page, () => page.keyboard.press("Control+s"));
  expect(name).toBe("tea-thunder-site.zip");
  const zip = await JSZip.loadAsync(bytes);
  const html = await zip.file("index.html")?.async("string");
  expect(html).toContain("Tea &amp; Thunder");
  expect(problems).toEqual([]);
});

test("edits on the page and in the fields are one work, with undo, redo and a draft", async ({ page }) => {
  const problems = watch(page);
  await open(page, "/builder/?template=minimalist");
  await expect(page.locator(".bar-state")).toHaveText("");
  await page.getByLabel("Headline", { exact: true }).fill("Umbrellas for goldfish");
  await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(headline(page)).not.toHaveText(/umbrellas/i);
  await page.keyboard.press("Control+Shift+z");
  await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);

  // On the page itself: the first click chooses the text, the second one puts the cursor into it.
  await headline(page).click();
  await headline(page).click();
  await page.keyboard.type("Raincoats for snails");
  await expect(page.getByLabel("Headline", { exact: true })).toHaveValue("Raincoats for snails");
  await kept(page);
  await page.reload();
  await expect(headline(page)).toHaveText(/raincoats for snails/i);
  await shoot(page, "builder.edited");
  expect(problems).toEqual([]);
});

test("the builder fits its window at every width", async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1180, 760], [1024, 768], [800, 1100], [390, 844], [360, 740], [320, 640]] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    expect(await overflow(page), `${width}`).toEqual([]);
    await shoot(page, `builder.at-${width}`);
  }
});

test("on a phone a sheet comes up and the page stays in sight", async ({ page }) => {
  await page.setViewportSize(sizes.phone);
  await open(page, "/builder/?template=launch");
  const tabs = page.getByRole("navigation", { name: "Tools" });
  await tabs.getByRole("button", { name: "Page" }).click();
  await shoot(page, "builder.phone-page");
  await page.getByRole("button", { name: "Countdown", exact: true }).click();
  await shoot(page, "builder.phone-countdown");
  await tabs.getByRole("button", { name: "Look" }).click();
  await shoot(page, "builder.phone-look");
  await tabs.getByRole("button", { name: /^Check/ }).click();
  await shoot(page, "builder.phone-check");
  await tabs.getByRole("button", { name: "Download" }).click();
  await shoot(page, "builder.phone-download");
});

test("windows and panels", async ({ page }) => {
  await open(page, "/builder/?template=minimalist");
  await page.getByLabel("Headline", { exact: true }).fill("Umbrellas for goldfish");
  await kept(page);
  for (const part of ["Template", "Colours", "Typefaces", "Background", "Layout", "Search and sharing", "Countdown", "Signup form"]) {
    await page.locator(".index").getByRole("button", { name: part, exact: true }).click();
    await page.waitForTimeout(350);
    await shoot(page, `builder.panel-${part.toLowerCase().replaceAll(" ", "-")}`);
  }
  await page.getByRole("button", { name: "Add a section" }).click();
  await page.waitForTimeout(350);
  await shoot(page, "builder.panel-add");
  await page.getByRole("button", { name: /^Questions and answers/ }).click();
  await page.waitForTimeout(500);
  await shoot(page, "builder.panel-block");
  await page.getByRole("button", { name: /before the launch/ }).click();
  await shoot(page, "builder.checklist");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Versions" }).click();
  await page.waitForTimeout(500);
  await shoot(page, "builder.versions");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Your projects" }).click();
  await page.waitForTimeout(700);
  await shoot(page, "builder.pages");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Full-screen preview" }).click();
  await expect(page.frameLocator(".preview-room iframe").locator(".lp-headline")).toBeVisible();
  await shoot(page, "builder.preview");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await page.waitForTimeout(700);
  await shoot(page, "builder.download");
});

test("a picture that is dropped on the builder goes behind the page", async ({ page }) => {
  await open(page, "/builder/?template=minimalist");
  await page.locator("input[type=file][accept='.json,image/*']").setInputFiles(png(900, 600));
  await expect(page.getByText("The picture is behind your page now")).toBeVisible();
  await expect(live(page).locator(".lp-bg")).toBeVisible();
  await page.waitForTimeout(500);
  await shoot(page, "builder.photo");
});
