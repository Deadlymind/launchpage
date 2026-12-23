// The main journeys: from the wall of posters to a finished page on disk.
import { readFileSync } from "node:fs";
import { expect, type FrameLocator, type Page, test } from "@playwright/test";
import JSZip from "jszip";
import { png } from "./samples";
import { calm, overflow, settle, shoot, sizes, watch } from "./site";

/** The page inside the workspace. */
const live = (page: Page): FrameLocator => page.frameLocator(".stage iframe");
const headline = (page: Page) => live(page).locator(".lp-headline");
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
/** A part of the page in the list of them. What needs attention says so after its name. */
const part = (page: Page, name: string) => page.locator(".index, .sheet").getByRole("button", { name: new RegExp(`^${name}( (Needs attention|Worth a look))?$`) });

async function open(page: Page, address = "/builder/"): Promise<void> {
  await page.goto(address);
  await settle(page);
  await expect(headline(page)).toBeVisible();
}
/** The way back that a message offers. The bar has an Undo of its own. */
const undoIn = (page: Page) => page.locator(".k-toast-action", { hasText: "Undo" }).last();
/** Waits until the work is on this device. */
const kept = (page: Page) => expect(page.locator(".bar-state")).toHaveText("Saved");

/** A real click on the page in the workspace. It is drawn smaller than it is, which a click through the frame does not take into account. */
async function press(page: Page, selector: string): Promise<void> {
  const inside = await live(page)
    .locator(selector)
    .first()
    .evaluate((one) => {
      const box = one.getBoundingClientRect();
      return { x: box.left + Math.min(box.width / 2, 60), y: box.top + Math.min(box.height / 2, 60) };
    });
  const sheet = await page.locator(".stage iframe").evaluate((one: HTMLIFrameElement) => {
    const box = one.getBoundingClientRect();
    return { x: box.left, y: box.top, scale: box.width / one.offsetWidth };
  });
  await page.mouse.click(sheet.x + inside.x * sheet.scale, sheet.y + inside.y * sheet.scale);
}

async function fileOf(page: Page, press_: () => Promise<void>): Promise<{ name: string; bytes: Buffer }> {
  const [download] = await Promise.all([page.waitForEvent("download"), press_()]);
  return { name: download.suggestedFilename(), bytes: readFileSync(await download.path()) };
}

/** Opens a downloaded page in a tab of its own that reaches nothing but what the test answers. */
async function visit(page: Page, html: string, answer: (address: URL, body: string | null) => { status: number; body?: string } | null = () => null): Promise<{ tab: Page; asked: string[] }> {
  const tab = await page.context().newPage();
  const asked: string[] = [];
  await tab.route("**/*", async (route) => {
    const address = new URL(route.request().url());
    if (address.href === "https://launch.test/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    asked.push(address.href);
    const known = answer(address, route.request().postData());
    if (!known) return route.abort();
    await route.fulfill({ status: known.status, headers: { "access-control-allow-origin": "*" }, body: known.body ?? "" });
  });
  await tab.goto("https://launch.test/");
  return { tab, asked };
}

test.describe("the wall", () => {
  test("prints a name on every poster and hands it over to the builder, by keyboard alone", async ({ page }) => {
    const problems = watch(page);
    await page.goto("/");
    await settle(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const name = page.getByLabel("What are you launching?");
    for (let presses = 0; presses < 20 && !(await name.evaluate((one) => one === document.activeElement)); presses += 1) await page.keyboard.press("Tab");
    await page.keyboard.type("Tea & Thunder");
    const posters = page.locator("ol[aria-label=Templates] > li");
    await expect(posters).toHaveCount(11);
    const printed = () => posters.evaluateAll((all) => all.filter((one) => /tea & thunder/i.test(one.querySelector(".still")?.shadowRoot?.textContent ?? "")).length);
    await expect.poll(printed).toBe(11);

    // Another poster comes to the front, and the button that opens the builder has the focus.
    const other = page.getByRole("button", { name: "Bring Construction to the front" });
    await other.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("link", { name: "Edit this page" })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(headline(page)).toContainText(/tea & thunder/i);
    await expect(live(page).locator("body")).toContainText("Under construction", { ignoreCase: true });
    await kept(page);
    expect(new URL(page.url()).search, "an own page needs no template in its address").toBe("");
    await shoot(page, "builder.from-the-wall");
    expect(problems).toEqual([]);
  });

  test("tears no word on a poster, nor in its name, in any language", async ({ page }) => {
    test.slow();
    for (const [lang, width] of [["ar", 1440], ["hi", 1440], ["ur", 1440], ["bn", 1440], ["ru", 1440], ["ko", 1440], ["en", 1440], ["de", 390], ["ru", 390], ["nl", 390], ["pl", 320]] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/?lang=${lang}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await calm(page);
      const torn = await page.evaluate(() => {
        const headlines = [...document.querySelectorAll(".still")].map((one) => one.shadowRoot?.querySelector(".lp-headline"));
        const range = document.createRange();
        return [...headlines, ...document.querySelectorAll(".front-bar > *")].flatMap((part) => {
          if (!part) return ["nothing there"];
          const found: string[] = [];
          const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
          for (let text = walk.nextNode(); text; text = walk.nextNode()) {
            for (const word of (text.textContent ?? "").matchAll(/[\p{L}\p{M}\p{N}]{2,}/gu)) {
              range.setStart(text, word.index);
              range.setEnd(text, word.index + word[0].length);
              const lines = [...range.getClientRects()].filter((line) => line.width > 0);
              if (lines.some((line) => line.top - lines[0].top > lines[0].height * 0.4)) found.push(word[0]);
            }
          }
          return found;
        });
      });
      expect(torn, `${lang} at ${width}`).toEqual([]);
    }
  });

  test("takes the date to every countdown, typed key by key", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    const date = page.getByLabel("When does it open?");
    await date.focus();
    await page.keyboard.type("0504");
    await page.keyboard.type("2031");
    await page.keyboard.press("Tab");
    await expect(date).toHaveValue(/^2031-05-04T/);
    await page.getByRole("link", { name: "Edit this page" }).click();
    await part(page, "Countdown").click();
    await expect(field(page, "Target date & time")).toHaveValue(/^2031-05-04T/);
    await expect(live(page).locator("body")).toContainText("2031");
  });
});

test.describe("the workspace", () => {
  test("edits on the page and in the fields are one work, with undo, redo and a draft", async ({ page }) => {
    const problems = watch(page);
    await open(page, "/builder/?template=minimalist");
    await expect(page.locator(".bar-state")).toHaveText("Example");
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
    await button(page, "Undo").click();
    await expect(headline(page)).not.toHaveText(/umbrellas/i);
    await page.keyboard.press("Control+Shift+z");
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);

    // On the page itself: the headline is chosen already, so a click puts the cursor into it.
    await press(page, ".lp-headline");
    await expect(live(page).locator(".lp-headline[contenteditable]")).toBeVisible();
    await page.keyboard.type("Raincoats for snails");
    await expect(field(page, "Headline")).toHaveValue("Raincoats for snails");
    await kept(page);
    await page.reload();
    await expect(headline(page)).toHaveText(/raincoats for snails/i);
    await shoot(page, "builder.edited");

    // And typed just before the tab is closed.
    await field(page, "Headline").fill("Boots for centipedes");
    await page.reload();
    await expect(headline(page)).toHaveText(/boots for centipedes/i);
    expect(problems).toEqual([]);
  });

  test("a click on the page opens what was clicked", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await press(page, ".lp-cd-units");
    await expect(page.getByRole("heading", { name: "Countdown" })).toBeVisible();
    await press(page, ".lp-form-row");
    await expect(page.getByRole("heading", { name: "Signup form" })).toBeVisible();
    await expect(field(page, "Address that receives the signups")).toBeVisible();
  });

  test("a template can be tried on and taken back from the versions", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await part(page, "Template").click();
    await button(page, "Construction").click();
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
    await expect(live(page).locator("body")).toHaveCSS("background-color", "rgb(255, 212, 0)");
    await button(page, "Versions").click();
    await page.getByRole("button", { name: "Bring back Before “Construction”" }).click();
    await expect(live(page).locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
  });

  test("a section is added, moved with the keyboard and deleted, and comes back", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await button(page, "Add a section").click();
    await button(page, /^Questions and answers/).click();
    const section = live(page).locator(".lp-block");
    await expect(section).toBeInViewport();
    await field(page, "Heading").fill("Ask the snail");
    await button(page, "Add a section").click();
    await button(page, /^Quote/).click();
    await expect(section).toHaveCount(2);
    await page.locator(".index").getByRole("button", { name: "Move Ask the snail" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(section.last()).toContainText("Ask the snail");
    await part(page, "Ask the snail").click();
    await page.keyboard.press("Delete");
    await expect(section).toHaveCount(1);
    await undoIn(page).click();
    await expect(section).toHaveCount(2);
    await expect(section.last()).toContainText("Ask the snail");
    // Something else happens before the message is answered: it goes, so that its Undo cannot take back the wrong change.
    await part(page, "Ask the snail").click();
    await page.keyboard.press("Delete");
    await expect(undoIn(page)).toBeVisible();
    await page.locator(".index").getByRole("button", { name: "Show Footer" }).click();
    await expect(live(page).locator("footer.lp-footer")).toHaveCount(0);
    await expect(undoIn(page)).toHaveCount(0);
    await page.keyboard.press("Control+z");
    await expect(live(page).locator("footer.lp-footer")).toHaveCount(1);
    await expect(section).toHaveCount(1);
    await page.keyboard.press("Control+z");
    await expect(section).toHaveCount(2);
  });

  test("a picture that is dropped on the builder goes behind the page, and its text can be read", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await page.locator("input[type=file][accept='.json,image/*']").setInputFiles(png(900, 600));
    await expect(page.getByText("The picture is behind your page now")).toBeVisible();
    await expect(live(page).locator(".lp-bg")).toBeVisible();
    await expect(headline(page)).toHaveCSS("color", "rgb(255, 255, 255)");
    await page.waitForTimeout(500);
    await shoot(page, "builder.photo");
    await expect(page.locator(".launch")).not.toContainText("hard to read");
    await undoIn(page).click();
    await expect(headline(page)).toHaveCSS("color", "rgb(17, 17, 17)");
  });

  test("the check leads to the field, and to the launch", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    const bar = page.getByRole("region", { name: "Check before the launch" });
    await bar.getByRole("button", { name: "The signup form has no address" }).first().click();
    await expect(field(page, "Address that receives the signups")).toBeFocused();
    await page.keyboard.type("https://forms.test/tea");
    await expect(bar).toContainText("Ready for launch");
    await expect(live(page).locator(".lp-notice")).toHaveCount(0);
    // A date in the past is a reason not to launch.
    await part(page, "Countdown").click();
    await field(page, "Target date & time").fill("2020-01-01T09:00");
    await expect(bar).toContainText("1 thing to do before the launch");
  });

  test("fits its window at every width", async ({ page }) => {
    for (const [width, height] of [[1440, 900], [1180, 760], [1024, 768], [820, 1180], [390, 844], [360, 740], [320, 640]] as const) {
      await page.setViewportSize({ width, height });
      await open(page);
      expect(await overflow(page), `${width}`).toEqual([]);
      await shoot(page, `builder.at-${width}`);
    }
  });

  test("on a phone a sheet comes up and the page stays in sight", async ({ page }) => {
    await page.setViewportSize(sizes.phone);
    await open(page, "/builder/?template=product-launch");
    const tabs = page.getByRole("navigation", { name: "Tools" });
    await tabs.getByRole("button", { name: "Page" }).click();
    await shoot(page, "builder.phone-page");
    await part(page, "Headline and text").click();
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
    await expect(headline(page)).toBeInViewport();
    await button(page, "Back to the contents").click();
    await part(page, "Countdown").click();
    await shoot(page, "builder.phone-countdown");
    await tabs.getByRole("button", { name: "Look" }).click();
    await shoot(page, "builder.phone-look");
    await tabs.getByRole("button", { name: /^Check/ }).click();
    await shoot(page, "builder.phone-check");
    await tabs.getByRole("button", { name: "Download" }).click();
    await shoot(page, "builder.phone-download");
    const { name, bytes } = await fileOf(page, () => page.getByRole("button", { name: "Download ZIP" }).click());
    expect(name).toMatch(/-site\.zip$/);
    expect(await (await JSZip.loadAsync(bytes)).file("website/index.html")?.async("string")).toContain("Umbrellas for goldfish");
  });

  test("a double click opens a window that stays, and makes one file", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await button(page, "Versions").dblclick();
    const sheet = page.locator("dialog[open]");
    const name = field(page, "Name of the version");
    await expect(name).toBeVisible();
    // Words are marked with the mouse, and the hand goes too far.
    await name.fill("Before lunch");
    const box = await name.boundingBox();
    if (!box) throw new Error("The field has no size.");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 30, y);
    await page.mouse.down();
    await page.mouse.move(30, y, { steps: 5 });
    await page.mouse.up();
    await expect(sheet).toHaveCount(1);
    await page.mouse.click(30, y);
    await expect(sheet).toHaveCount(0);

    const files: string[] = [];
    page.on("download", (one) => files.push(one.suggestedFilename()));
    await button(page, "Download").dblclick();
    await button(page, "Download ZIP").dblclick();
    await expect.poll(() => files.length).toBe(1);
    await button(page, "Download single HTML").dblclick();
    await expect.poll(() => files.length).toBe(2);
    await page.waitForTimeout(900);
    expect(files).toEqual(["nightbus-site.zip", "nightbus.html"]);
  });

  test("windows and panels, for the pictures", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await kept(page);
    for (const name of ["Template", "Colours", "Typefaces", "Background", "Layout", "Search and sharing", "Countdown", "Signup form"]) {
      await part(page, name).click();
      await page.waitForTimeout(350);
      await shoot(page, `builder.panel-${name.toLowerCase().replaceAll(" ", "-")}`);
    }
    await button(page, "Add a section").click();
    await page.waitForTimeout(350);
    await shoot(page, "builder.panel-add");
    await button(page, /^Features/).click();
    await page.waitForTimeout(900);
    await shoot(page, "builder.panel-block");
    await page.locator(".launch-sum").click();
    await shoot(page, "builder.checklist");
    await page.keyboard.press("Escape");
    for (const [name, picture] of [["Versions", "versions"], ["Your projects", "pages"], ["Full-screen preview", "preview"], ["Download", "download"]] as const) {
      await button(page, name).click();
      await page.waitForTimeout(1200);
      await shoot(page, `builder.${picture}`);
      await page.keyboard.press("Escape");
      await expect(page.locator("dialog[open]")).toHaveCount(0);
    }
  });
});

test.describe("what is downloaded", () => {
  test("the ZIP holds a page for each headline, and both work anywhere", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await button(page, "Compare with another headline").click();
    await field(page, "Headline").fill("Raincoats for snails");
    await part(page, "Signup form").click();
    await field(page, "Address that receives the signups").fill("https://forms.test/tea");
    const { name, bytes } = await fileOf(page, () => page.keyboard.press("Control+s"));
    expect(name).toBe("nightbus-site.zip");
    const zip = await JSZip.loadAsync(bytes);
    const names = Object.keys(zip.files).filter((one) => !one.endsWith("/"));
    const pages = names.filter((one) => one.endsWith("index.html"));
    expect(pages).toHaveLength(2);
    const texts = await Promise.all(pages.map((one) => zip.file(one)?.async("string") ?? ""));
    const headlines = texts.map((html) => (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? "").replace(/<[^>]+>/g, ""));
    expect(headlines.sort()).toEqual(["Raincoats for snails", "Umbrellas for goldfish"]);
    // The project also holds what is hidden. It stays outside of what goes online.
    expect(names.filter((one) => !one.includes("/")).sort()).toEqual(["README.md", "launchpage-project.json"]);
    // Every file a page asks for is in the ZIP, beside it.
    for (const [at, html] of texts.entries()) {
      const folder = pages[at].slice(0, -"index.html".length);
      const files = [...html.matchAll(/(?:href|src)="(?!https?:|data:|mailto:|#)([^"]+)"/g)].map((hit) => hit[1].replace(/^\.\//, "") || "index.html");
      expect(files.length).toBeGreaterThan(1);
      for (const file of files) expect(names, `${pages[at]} asks for ${file}`).toContain(folder + file);
    }
  });

  test("one file is a whole page: it counts down, signs people up and says when that failed", async ({ page }) => {
    await open(page, "/builder/?template=minimalist");
    await part(page, "Signup form").click();
    await field(page, "Address that receives the signups").fill("https://forms.test/tea");
    await part(page, "Countdown").click();
    await field(page, "Target date & time").fill("2099-01-01T00:00");
    await page.getByRole("button", { name: "Download", exact: true }).click();
    const { name, bytes } = await fileOf(page, () => page.getByRole("button", { name: "Download single HTML" }).click());
    expect(name).toBe("nightbus.html");
    const html = bytes.toString("utf8");

    const sent: string[] = [];
    let works = false;
    const { tab, asked } = await visit(page, html, (address, body) => {
      if (address.host !== "forms.test") return null;
      sent.push(body ?? "");
      return { status: works ? 200 : 500, body: "{}" };
    });
    const problems = watch(tab);
    await expect(tab.locator(".lp-headline")).toBeVisible();
    await tab.evaluate(() => document.fonts.ready);
    await shoot(tab, "page.minimalist");
    expect(asked, "the page asks nobody for anything").toEqual([]);

    // The days to go, worked out here from the date in the file.
    const target = Date.parse(/data-target="([^"]+)"/.exec(html)?.[1] ?? "");
    const days = Math.floor((target - Date.now()) / 86_400_000);
    await expect(tab.locator(".lp-cd-units")).toContainText(String(days));

    await tab.locator("input[type=email]").fill("snail@example.com");
    await tab.locator("input[type=email]").press("Enter");
    await expect(tab.locator(".lp-form")).toContainText("Something went wrong");
    works = true;
    await tab.locator("input[type=email]").press("Enter");
    await expect(tab.locator("body")).toContainText("Thanks! We'll email you when we launch.");
    expect(sent).toHaveLength(2);
    expect(decodeURIComponent(sent[1])).toContain("snail@example.com");
    expect(problems.filter((one) => !one.includes("500"))).toEqual([]);
  });

  test("nothing runs out of the page, however long the words are", async ({ page }) => {
    const long = "Donaudampfschifffahrtsgesellschaftskapitänsmützenfabrik GmbH";
    const say = "We are painting the walls, sweeping the floor, and arguing about the colour of the door until Friday. ";
    const items = Array.from({ length: 7 }, (_, at) => ({ title: at % 3 ? `Entry ${at}` : long, text: say, price: "€1,234,567.89", note: "per month, billed yearly", label: "Choose this one", url: "https://launch.test/" }));
    const config = (layout: string, frame: string, countdownStyle: string, headingFont: string) => ({
      brand: { name: long },
      content: { headline: `${long} opens in May`, description: say.repeat(3), showPrice: true, price: "€1,234,567,890.00", priceNote: say, showStatus: true, status: say, showProgress: true, progress: 100, progressLabel: say, showHighlights: true, highlights: [say, long, "Short"].map((text) => ({ text })) },
      countdown: { enabled: true, target: "2099-12-31T23:59", timezone: "UTC", units: { days: "Unterrichtstage", hours: "Stunden", minutes: "Minuten", seconds: "Sekunden" } },
      form: { enabled: true, endpoint: "https://forms.test/tea", includeName: true, buttonLabel: "Send me one message on the day it opens", privacyNote: say },
      buttons: [long, "Read more", "Read more"].map((label) => ({ label, url: "https://launch.test/" })),
      contact: { show: true, email: "a.very.long.address.of.a.person@donaudampfschifffahrtsgesellschaft.example", phone: "+43 1 234 56 78 90", address: "Lange Straße der Pariser Kommune 123, 1010 Wien" },
      blocks: ["features", "questions", "team", "quote", "prices", "text"].map((kind) => ({ kind, title: long, text: say, items })),
      design: { layout, frame, countdownStyle, headingFont, headlineScale: layout === "centered" ? "xl" : "fit" },
      footer: { enabled: true, text: `© {year} ${long}` },
    });
    await open(page);
    for (const [layout, frame, style, font] of [["poster", "none", "boxes", "raleway"], ["halves", "none", "flip", "unbounded"], ["split", "line", "minimal", "playfair"], ["card", "none", "outline", "cormorant"], ["centered", "double", "band", "syne"]] as const) {
      const file = { name: "long.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "LaunchPage", format: 1, config: config(layout, frame, style, font) })) };
      await page.locator("input[type=file][accept='.json,image/*']").setInputFiles(file);
      await expect(headline(page)).toContainText("opens in May");
      await expect(live(page).locator(`.lp-${layout === "poster" ? "cols" : layout === "halves" ? "halves" : layout === "split" ? "split" : layout === "card" ? "panel" : "solo"}`).first()).toBeVisible();
      await page.getByRole("button", { name: "Download", exact: true }).click();
      const { bytes } = await fileOf(page, () => page.getByRole("button", { name: "Download single HTML" }).click());
      await page.keyboard.press("Escape");
      const { tab } = await visit(page, bytes.toString("utf8"));
      // The parts of a page come in one after the other.
      await tab.evaluate(() => Promise.all(document.getAnimations().flatMap((one) => (one instanceof CSSAnimation && one.animationName === "lp-in" ? [one.finished] : []))));
      for (const [width, height] of [[1440, 900], [820, 1180], [390, 844], [320, 640]] as const) {
        await tab.setViewportSize({ width, height });
        const out = await tab.evaluate(() => {
          const seen = (one: Element) => one.checkVisibility({ visibilityProperty: true }) && !one.matches(".lp-hp, .lp-sr") && !one.closest(".lp-bg");
          const name = (one: Element) => `${one.tagName} ${one.className} ${one.textContent?.slice(0, 30)}`;
          const found: string[] = [];
          // Each box a text stands in, with the edges it must not cross.
          for (const box of [document.body, ...document.querySelectorAll(".lp-cols > *, .lp-half, .lp-split > *, .lp-panel, .lp-list > li")]) {
            const edge = box.getBoundingClientRect();
            for (const one of box.querySelectorAll("*")) {
              const { left, right, width } = one.getBoundingClientRect();
              if (width && seen(one) && (left < edge.left - 1.5 || right > edge.right + 1.5)) found.push(`${name(one)} leaves ${name(box).slice(0, 40)}`);
            }
          }
          // A number stays in one piece, and inside its box.
          for (const one of document.querySelectorAll(".lp-cd-num, .lp-progress-head strong")) {
            const text = document.createRange();
            text.selectNodeContents(one);
            const lines = [...text.getClientRects()];
            if (new Set(lines.map((line) => Math.round(line.top))).size > 1) found.push(`${name(one)} is torn`);
            if (lines.some((line) => line.width > one.getBoundingClientRect().width + 1.5)) found.push(`${name(one)} is wider than its box`);
          }
          return [document.documentElement.scrollWidth - document.documentElement.clientWidth, ...new Set(found)].slice(0, 6);
        });
        expect(out, `${layout} in ${font} at ${width}`).toEqual([0]);
        if (layout === "poster" || layout === "centered") await shoot(tab, `page.long-${layout}-${width}`);
      }
      await tab.close();
    }
  });

  test("a project file opens as a project of its own", async ({ page }) => {
    await open(page, "/builder/?template=dark-tech");
    await field(page, "Headline").fill("Umbrellas for goldfish");
    await page.getByRole("button", { name: "Download", exact: true }).click();
    const { name, bytes } = await fileOf(page, () => page.getByRole("button", { name: "Export project (.json)" }).click());
    expect(name).toMatch(/\.launchpage\.json$/);
    await page.keyboard.press("Escape");
    await field(page, "Headline").fill("Something else");
    await kept(page);
    await page.locator("input[type=file][accept='.json,image/*']").setInputFiles({ name, mimeType: "application/json", buffer: bytes });
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
    await expect(field(page, "Project name")).toHaveValue(/\(imported\)$/);
    await button(page, "Your projects").click();
    await expect(page.locator(".page-list > li")).toHaveCount(2);

    // Not every JSON file is one of ours, and not every file is JSON.
    await page.keyboard.press("Escape");
    await page.locator("input[type=file][accept='.json,image/*']").setInputFiles({ name: "menu.json", mimeType: "application/json", buffer: Buffer.from('{"soup":"of the day"}') });
    await expect(page.getByText("Not a LaunchPage project file.")).toBeVisible();
    await page.locator("input[type=file][accept='.json,image/*']").setInputFiles({ name: "torn.json", mimeType: "application/json", buffer: Buffer.from('{"soup":') });
    await expect(page.getByText("The file is not valid JSON.")).toBeVisible();
    await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
  });
});

test("the same page in two tabs: the later change counts, and the other one is offered", async ({ page, context }) => {
  await open(page, "/builder/?template=minimalist");
  await field(page, "Headline").fill("Umbrellas for goldfish");
  await kept(page);
  const second = await context.newPage();
  await open(second);
  await expect(headline(second)).toHaveText(/umbrellas for goldfish/i);
  // What changes in the first second after opening counts as done by the app itself.
  await second.waitForTimeout(1200);
  await field(second, "Headline").fill("Raincoats for snails");
  await expect(second.locator(".bar-state")).toHaveText("Saving…");
  await kept(second);
  await field(page, "Headline").fill("Boots for millipedes");
  await expect(page.locator(".bar-state")).toHaveText("Saving…");
  await kept(page);
  await page.reload();
  await expect(headline(page)).toHaveText(/boots for millipedes/i);
  await page.getByRole("button", { name: "Show the other one" }).click();
  await expect(headline(page)).toHaveText(/raincoats for snails/i);
  await page.getByRole("button", { name: "Switch back" }).click();
  await expect(headline(page)).toHaveText(/boots for millipedes/i);
});

test("a page that is deleted comes back as it was", async ({ page }) => {
  await open(page, "/builder/?template=minimalist");
  await field(page, "Headline").fill("Umbrellas for goldfish");
  await button(page, "Your projects").click();
  await page.getByRole("button", { name: "Delete Nightbus" }).click();
  await expect(headline(page)).toHaveText(/nightbus opens soon/i);
  await expect(page.locator(".bar-state")).toHaveText("Example");
  await undoIn(page).click();
  await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
  await page.reload();
  await expect(headline(page)).toHaveText(/umbrellas for goldfish/i);
});
