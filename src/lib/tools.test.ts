import { beforeEach, describe, expect, it, vi } from "vitest";
import { newBlock, newItem } from "./blocks";
import { runChecks, visibleSamples } from "./checks";
import { oldConfig, oldSamples } from "./fixtures/old-project";
import { oldSample, oldSampleNotes } from "./fixtures/old-sample";
import { hostingReadme, hostsFor } from "./hosting";
import type { Rgb } from "./colour";
import { coverFor, extremes, legible, onPhoto, pairsOf, ratioText } from "./legibility";
import { addVersion, classicCount, classicLast, clearSavedWork, draftKey, fingerprint, listPages, notePage, packVersions, readPage, readVersions, removePage, takeClassic, thinned, unpackVersions, type Version, writePage } from "./projects";
import { editDoc } from "./samples";
import { applyPalette, NO_LOCKS, PALETTES, shuffle } from "./shuffle";
import { docFromTemplate, dressedAs, getTemplate, TEMPLATES } from "./templates";
import type { PageConfig } from "./types";

// The shelf of the kit is IndexedDB, which Node does not have. A map stands in for it here; the browser tests use the real one.
const shelf = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@/kit", async () => ({
  fromClassic: (await import("@/kit/classic")).fromClassic,
  asideOf: (name: string) => `${name}~other`,
  readKey: async (key: string) => shelf.get(key),
  writeKeys: async (entries: [string, unknown][]) => {
    for (const [key, value] of entries) shelf.set(key, structuredClone(value));
  },
  removeKeys: async (keys: string[]) => {
    for (const key of keys) shelf.delete(key);
  },
}));

const now = Date.UTC(2031, 0, 1);
const doc = (id = "minimalist") => docFromTemplate(id, { target: "2031-05-04T09:00" });
const check = (config: PageConfig, samples = {}) => new Map(runChecks({ config, samples }, { now }).map((one) => [one.id, one]));
const patched = (change: (config: PageConfig) => PageConfig) => change(doc().config);

describe("a photo behind the page", () => {
  const photo = { id: "img_2", name: "street.jpg", mime: "image/jpeg", dataUrl: "data:image/jpeg;base64,AA==" };
  const night: Rgb[] = [[4, 6, 10], [20, 24, 32], [60, 66, 80]];
  const everything: Rgb[] = [[0, 0, 0], [128, 128, 128], [255, 255, 255]];

  it("gets a dark cover and white text where black text would need the photo hidden", () => {
    const { design } = onPhoto(doc("minimalist").config, photo, everything);
    expect(design.background).toMatchObject({ kind: "image", image: photo, overlayColor: "#140d0a" });
    expect(design.textColor).toBe("#ffffff");
    // White needs a ground no lighter than #767676. Over a white part of the photo that takes a cover of 58 percent.
    const lightest = 255 - (255 - 13) * (design.background.overlayOpacity / 100);
    expect(lightest).toBeLessThanOrEqual(118);
    expect(design.background.overlayOpacity).toBeLessThanOrEqual(70);
  });

  it("keeps the colours of a dark page on a dark photo", () => {
    const { config } = doc("dark-tech");
    const { design } = onPhoto(config, photo, night);
    expect(design.textColor).toBe(config.design.textColor);
    expect(design.background.overlayOpacity).toBeLessThanOrEqual(40);
  });

  it("leaves the cover alone that somebody set, as long as it does its work", () => {
    const first = onPhoto(doc("minimalist").config, photo, everything);
    const mine = { ...first, design: { ...first.design, background: { ...first.design.background, overlayOpacity: 90 } } };
    expect(onPhoto(mine, { ...photo, id: "img_3" }, night).design.background.overlayOpacity).toBe(90);
  });

  it("notices white letters in a white field", () => {
    const { config } = doc("dark-tech");
    const weak = pairsOf({ ...config, design: { ...config.design, textColor: "#ffffff", surfaceStyle: "solid", surfaceColor: "#ffffff", surfaceOpacity: 100 } }).find((pair) => pair.ink === "textColor");
    expect(weak?.ratio).toBe(1);
  });

  it("writes a contrast with one decimal, and never rounds a miss up to the rule", () => {
    // White on #d6150a is 5.2885 to 1, worked out by hand.
    expect(ratioText(pairsOf(doc("minimalist").config).find((pair) => pair.ink === "accentTextColor")?.ratio ?? 0, 4.5)).toBe("5.3");
    expect(ratioText(4.46, 4.5)).toBe("4.4");
  });
});

describe("another template for a page", () => {
  const start = doc("minimalist");
  const mine = editDoc(start, (config) => ({
    ...config,
    brand: { ...config.brand, name: "Tea & Thunder", logo: { id: "img_1", name: "cup.svg", mime: "image/svg+xml", dataUrl: "data:image/svg+xml,cup" } },
    content: { ...config.content, headline: "Steeped for three years" },
    form: { ...config.form, endpoint: "https://forms.test/1" },
    contact: { ...config.contact, email: "kettle@tea.test" },
    countdown: { ...config.countdown, target: "2031-06-07T08:00", timezone: "Asia/Tokyo" },
    buttons: [{ id: "b1", label: "Read on", url: "https://tea.test/", style: "primary", newTab: false }],
    socials: [{ id: "s1", platform: "github", url: "https://github.com/tea" }],
    blocks: [newBlock("quote").block],
  }));

  it("changes only the look, unless it is asked for the texts too", () => {
    const plain = dressedAs(mine, getTemplate("status"), false);
    expect(plain.config.content).toEqual(mine.config.content);
    expect(plain.config.design.headingFont).toBe(getTemplate("status").design.headingFont);
    expect(plain.config.templateId).toBe("status");
  });

  it("keeps what somebody brought along, linked to or set up", () => {
    const { config, samples } = dressedAs(mine, getTemplate("status"), true);
    expect(config.content.headline).not.toBe("Steeped for three years");
    expect(samples["content.headline"] ?? "").not.toBe("");
    expect(config.brand).toMatchObject({ name: "Tea & Thunder", logo: { id: "img_1" } });
    expect(samples["brand.name"]).toBe(undefined);
    expect(config.form.endpoint).toBe("https://forms.test/1");
    expect(config.contact.email).toBe("kettle@tea.test");
    expect(config.countdown).toMatchObject({ target: "2031-06-07T08:00", timezone: "Asia/Tokyo" });
    expect(config.buttons).toEqual(mine.config.buttons);
    expect(config.socials).toEqual(mine.config.socials);
    expect(config.blocks).toEqual(mine.config.blocks);
  });
});

describe("ready for launch", () => {
  it("stops at a form without an address and offers a way out", () => {
    const found = check(doc().config).get("form");
    expect(found).toMatchObject({ level: "stop", part: "form", field: "form.endpoint" });
    const fixed = found?.fix && "change" in found.fix ? found.fix.change(doc().config) : null;
    expect(fixed).toMatchObject({ form: { enabled: false } });
    const written = patched((config) => ({ ...config, contact: { ...config.contact, email: "hi@tea.test" } }));
    expect(check(written).get("form")?.fix?.label).toBe("Show an email button instead");
    expect(check(patched((config) => ({ ...config, form: { ...config.form, endpoint: "https://forms.test/1" } }))).get("form")).toMatchObject({ level: "good", detail: "forms.test" });
    expect(check(patched((config) => ({ ...config, form: { ...config.form, endpoint: "http://forms.test/1" } }))).get("form")?.level).toBe("stop");
  });

  it("sees a date that has passed, is impossible, or leads nowhere", () => {
    const dated = (target: string, more = {}) => check(patched((config) => ({ ...config, countdown: { ...config.countdown, target, ...more } }))).get("date");
    expect(dated("2030-05-04T09:00")).toMatchObject({ level: "stop", title: "The date has already passed" });
    expect(dated("2031-02-31T09:00")?.title).toBe("The countdown has no valid date");
    expect(dated("2031-05-04T09:00", { onExpire: "redirect", redirectUrl: "" })?.level).toBe("stop");
    expect(dated("2031-01-03T00:00", { timezone: "UTC" })).toMatchObject({ level: "good", detail: "2 days to go" });
    const fix = dated("2030-05-04T09:00")?.fix;
    expect(fix && "change" in fix && fix.change(doc().config)).toMatchObject({ countdown: { target: expect.stringMatching(/^2031-01-31T/) } });
  });

  it("finds links that lead nowhere", () => {
    const config = patched((one) => ({
      ...one,
      buttons: [{ id: "b1", label: "Buy", url: "", style: "primary", newTab: false }, { id: "b2", label: "Read", url: "https://tea.test", style: "primary", newTab: false }],
      socials: [{ id: "s1", platform: "instagram", url: "https://instagram.com/" }, { id: "s2", platform: "github", url: "https://github.com/tea" }],
      contact: { ...one.contact, show: true, email: "hello@example.com" },
    }));
    const found = check(config);
    expect([...found.keys()].filter((id) => id.startsWith("link."))).toEqual(["link.url.b1", "link.social.s1", "link.contact.email"]);
    expect(found.has("links")).toBe(false);
  });

  it("counts our own examples, but not the headline once it carries another name", () => {
    const fresh = doc();
    expect(visibleSamples(fresh.config, fresh.samples).map((one) => one.place)).toEqual(["brand.name", "content.headline", "content.description"]);
    const named = editDoc(fresh, (config) => ({ ...config, brand: { ...config.brand, name: "Teapot" } }));
    expect(visibleSamples(named.config, named.samples).map((one) => one.place)).toEqual(["content.description"]);
    expect(check(named.config, {}).get("samples")?.level).toBe("good");
  });

  it("measures the contrast and mends it", () => {
    const pale = patched((config) => ({ ...config, design: { ...config.design, mutedColor: "#bbbbbb" } }));
    const found = check(pale).get("contrast");
    expect(found).toMatchObject({ level: "stop", field: "design.mutedColor" });
    const mended = found?.fix && "change" in found.fix ? (found.fix.change(pale) as PageConfig) : pale;
    expect(check(mended).get("contrast")?.level).toBe("good");
  });

  it("asks for a picture to share, for hidden pages and for descriptions of pictures", () => {
    const image = { id: "i", name: "big.jpg", mime: "image/jpeg", dataUrl: `data:image/jpeg;base64,${"A".repeat(4_000_000)}` };
    const pictures = { ...newBlock("pictures").block, items: [newItem({ image })] };
    const found = check(patched((config) => ({ ...config, blocks: [pictures, newBlock("pictures").block], seo: { ...config.seo, noindex: true } })));
    expect(found.get("share")?.level).toBe("look");
    expect(found.get("index")?.title).toBe("Search engines are asked to stay away");
    expect(found.get(`alt.${pictures.id}`)?.title).toBe("1 picture has no description");
    expect([...found.keys()].some((id) => id.startsWith("empty."))).toBe(true);
    expect(found.get("weight")?.level).toBe("look");
  });
});

describe("what can be read", () => {
  // With a form, and with a section on every ground that there is.
  const full = (config: PageConfig): PageConfig => ({ ...config, form: { ...config.form, enabled: true }, blocks: (["page", "tint", "accent"] as const).map((tone) => ({ ...newBlock("team").block, tone })) });

  it("is every text of every template", () => {
    for (const { id } of TEMPLATES) for (const pair of pairsOf(full(doc(id).config))) expect(pair.ratio, `${id} ${pair.ink}`).toBeGreaterThanOrEqual(pair.wanted);
  });

  it("is every text of every set of colours, on every template", () => {
    for (const { id } of TEMPLATES) {
      for (const palette of PALETTES) for (const pair of pairsOf(applyPalette(full(doc(id).config), palette))) expect(pair.ratio, `${id} ${palette.name} ${pair.ink}`).toBeGreaterThanOrEqual(pair.wanted);
    }
  });

  it("counts the photo behind the text, and covers it as far as needed", () => {
    const image = { id: "i", name: "p.jpg", mime: "image/jpeg", dataUrl: "data:image/jpeg;base64,AAAA" };
    const config = patched((one) => ({ ...one, design: { ...one.design, textColor: "#ffffff", mutedColor: "#ffffff", background: { ...one.design.background, kind: "image", image, overlayColor: "#000000", overlayOpacity: 0 } } }));
    const photo = extremes(new Uint8ClampedArray([0, 0, 0, 255, 250, 250, 250, 255]));
    expect(legible(config, photo)).toBeNull();
    const cover = coverFor(config, photo) ?? 0;
    expect(cover).toBeGreaterThan(40);
    expect(coverFor({ ...config, design: { ...config.design, background: { ...config.design.background, overlayOpacity: cover } } }, photo)).toBe(cover);
  });
});

describe("shuffle", () => {
  it("never shows a page that cannot be read", () => {
    const looks = new Set<string>();
    for (let seed = 1; seed <= 400; seed += 1) {
      const next = shuffle(doc().config, seed);
      for (const pair of pairsOf(next)) expect(pair.ratio, `seed ${seed} ${pair.ink}`).toBeGreaterThanOrEqual(pair.wanted);
      looks.add(JSON.stringify([next.design.layout, next.design.headingFont, next.design.background.color]));
    }
    expect(looks.size).toBeGreaterThan(300);
  });

  it("gives the same look for the same number and leaves texts alone", () => {
    const config = doc("maintenance").config;
    expect(shuffle(config, 7)).toEqual(shuffle(config, 7));
    expect(shuffle(config, 7).content).toBe(config.content);
  });

  it("leaves alone what is locked", () => {
    const { config } = doc("domain");
    for (let seed = 1; seed <= 60; seed += 1) {
      const colours = shuffle(config, seed, { ...NO_LOCKS, colours: true }).design;
      expect([colours.textColor, colours.background.color, colours.animation]).toEqual([config.design.textColor, config.design.background.color, config.design.animation]);
      expect(shuffle(config, seed, { ...NO_LOCKS, type: true }).design.headingFont).toBe("sora");
      expect(shuffle(config, seed, { ...NO_LOCKS, layout: true }).design).toMatchObject({ layout: "poster", countdownStyle: "boxes", radius: 14 });
    }
  });
});

describe("hosting", () => {
  it("explains status 503 for outages only", () => {
    const server = (id: string) => hostsFor(doc(id).config).find((host) => host.id === "server");
    expect(server("maintenance")?.code?.map((one) => one.name)).toEqual(["Nginx", "Apache"]);
    expect(server("minimalist")?.code?.[0].text).toContain("root /var/www/website;");
  });

  it("writes a README about this page, whatever its name is", () => {
    const config = patched((one) => ({ ...one, brand: { ...one.brand, name: "Tea`pot\n# <b>" }, form: { ...one.form, endpoint: "https://forms.test/a`b" }, headlines: [{ id: "a", text: "A" }, { id: "b", text: "B" }] }));
    const text = hostingReadme(config);
    expect(text.split("\n")[0]).toBe("# Tea\\`pot \\# \\<b\\>");
    expect(text).toContain("Signups go to ``https://forms.test/a`b``.");
    expect(text).toContain("version-a/, version-b/");
    // A headline that nobody has written yet makes no folder.
    expect(hostingReadme({ ...config, headlines: [{ id: "a", text: "A" }, { id: "b", text: " " }] })).toContain("- `website/`");
    expect(text).toContain("SIL Open Font License: Inter.");
    expect(hostingReadme(doc("status").config)).toContain("ErrorDocument 503");
    expect(text).not.toMatch(/undefined|\[object/);
    expect(text).toContain("It asks no other site for fonts, pictures or scripts.");
    expect(hostingReadme({ ...config, seo: { ...config.seo, customHead: "<script src=\"https://counter.test/a.js\"></script>" } })).toContain("What your own head code loads comes on top.");
  });
});

describe("pages on this device", () => {
  const local = new Map<string, string>();
  beforeEach(() => {
    shelf.clear();
    local.clear();
    // Object.keys() lists the entries of a real localStorage, too.
    const storage = new Proxy(
      { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => void local.set(key, value), removeItem: (key: string) => void local.delete(key) },
      { ownKeys: () => [...local.keys()], getOwnPropertyDescriptor: (_, key) => (local.has(String(key)) ? { enumerable: true, configurable: true, value: local.get(String(key)) } : undefined) },
    );
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", {});
  });

  /** Two pages as the classic design stores them, one of them damaged. */
  const classic = (config: object = oldConfig, samples: unknown = oldSamples, at = 1_700_000_000_000) => {
    local.set("launchpage:projects", JSON.stringify([{ id: "proj_1", name: "Tea", updatedAt: at, templateId: "startup" }, { id: "proj_2", name: "Broken", updatedAt: 1, templateId: "x" }]));
    local.set("launchpage:project:proj_1", JSON.stringify(config));
    local.set("launchpage:samples:proj_1", JSON.stringify(samples));
    local.set("launchpage:project:proj_2", "{not json");
    local.set("launchpage:last", "proj_1");
  };
  const theirs = () => JSON.stringify([...local].filter(([key]) => key.startsWith("launchpage:")));
  const headline = (text: string) => ({ ...oldConfig, content: { ...oldConfig.content, headline: text } });

  it("takes over the pages of the classic design and leaves them as they are", async () => {
    classic();
    const before = theirs();
    expect((await takeClassic()).map((one) => one.id)).toEqual(["proj_1"]);
    expect(await readPage("proj_1")).toMatchObject({ name: "Tea", config: oldConfig, samples: { "content.eyebrow": "Early access" } });
    expect(await listPages()).toEqual([expect.objectContaining({ id: "proj_1", name: "Tea", at: 1_700_000_000_000 })]);
    expect(classicLast()).toBe("proj_1");
    expect(classicCount()).toBe(2);
    expect(theirs()).toBe(before);
    expect(await takeClassic()).toEqual([]);
  });

  it("does not take a page twice because it was stored again, in another order and another language", async () => {
    classic();
    await takeClassic();
    const turned = Object.fromEntries(Object.entries({ ...oldConfig, content: { ...oldConfig.content, eyebrow: "Früher Zugang" } }).reverse());
    classic(turned, oldSamples.map(([place, key, text]) => [place, key, place === "content.eyebrow" ? "Früher Zugang" : text]), 1_800_000_000_000);
    expect(await takeClassic()).toEqual([]);
  });

  it("follows a page that only the classic design has changed", async () => {
    classic();
    await takeClassic();
    classic(headline("Tea at noon"), oldSamples, 1_700_000_100_000);
    expect(await takeClassic()).toEqual([expect.objectContaining({ id: "proj_1", twice: false })]);
    expect((await readPage("proj_1"))?.config.content.headline).toBe("Tea at noon");
    expect(await listPages()).toHaveLength(1);
  });

  it("keeps both versions of a page that was changed on both sides", async () => {
    classic();
    await takeClassic();
    const mine = await readPage("proj_1");
    await writePage("proj_1", { ...(mine ?? { config: doc().config, samples: {} }), name: "Mine" });
    classic(headline("Tea at noon"), oldSamples, 1_700_000_100_000);
    const [second] = await takeClassic();
    expect(second.id === "proj_1").toBe(false);
    expect(second.twice).toBe(true);
    expect((await readPage(second.id))?.config.content.headline).toBe("Tea at noon");
    expect((await readPage("proj_1"))?.name).toBe("Mine");
    // From now on the second one follows.
    classic(headline("Tea at one"), oldSamples, 1_700_000_200_000);
    expect((await takeClassic()).map((one) => one.id)).toEqual([second.id]);
    expect(await listPages()).toHaveLength(2);
  });

  it("keeps both versions when the browser was closed before the list heard of the last change here", async () => {
    classic();
    await takeClassic();
    const mine = await readPage("proj_1");
    const changed = { ...mine, config: { ...oldConfig, content: { ...oldConfig.content, headline: "Tea at ten" } } };
    shelf.set(draftKey("proj_1"), { version: 1, at: 1_700_000_050_000, value: changed });
    classic(headline("Tea at noon"), oldSamples, 1_700_000_100_000);
    expect(await takeClassic()).toEqual([expect.objectContaining({ twice: true })]);
    expect((await readPage("proj_1"))?.config.content.headline).toBe("Tea at ten");
    expect(await listPages()).toHaveLength(2);
  });

  it("leaves out the sample that the classic builder stores by itself on a first visit", async () => {
    // Nine o'clock in Berlin on 22 January, thirty days after the visit.
    const visit = Date.UTC(2026, 11, 23, 8);
    classic(oldSample, oldSampleNotes, visit);
    expect(await takeClassic()).toEqual([]);
    expect(await listPages()).toEqual([]);
    expect(classicCount()).toBe(2);
    // With a date, or with a word of the visitor's own, it is a page.
    classic({ ...oldSample, countdown: { ...oldSample.countdown, target: "2027-03-01T09:00" } }, oldSampleNotes, visit);
    expect(await takeClassic()).toHaveLength(1);
    classic({ ...oldSample, content: { ...oldSample.content, headline: "Tea at ten" } }, oldSampleNotes, visit);
    expect(await takeClassic()).toHaveLength(1);
    expect((await readPage("proj_1"))?.config.content.headline).toBe("Tea at ten");
  });

  it("does not bring back what was deleted here", async () => {
    classic();
    await takeClassic();
    await removePage("proj_1");
    expect(await takeClassic()).toEqual([]);
    expect(await listPages()).toEqual([]);
    classic(headline("Tea at noon"), oldSamples, 1_700_000_100_000);
    expect(await takeClassic()).toHaveLength(1);
  });

  it("brings a deleted page back as it was", async () => {
    await writePage("a", { name: null, ...doc() }, 5);
    await addVersion("a", doc(), "kept", "First");
    const undo = await removePage("a");
    expect(await listPages()).toEqual([]);
    expect(shelf.has(draftKey("a"))).toBe(false);
    await undo();
    expect(await listPages()).toEqual([expect.objectContaining({ id: "a", name: "Nightbus", at: 5 })]);
    expect(await readVersions("a")).toHaveLength(1);
  });

  it("clears what both designs have stored, and nothing else", async () => {
    classic();
    local.set("other-app", "1");
    await takeClassic();
    await addVersion("proj_1", doc(), "kept");
    await clearSavedWork();
    expect([...shelf.values()]).toEqual([]);
    expect([...local.keys()].filter((key) => !key.startsWith("loadout."))).toEqual(["other-app"]);
    // A page that is made over there later is news again.
    classic();
    expect(await takeClassic()).toHaveLength(1);
  });

  it("stores a picture once, however many versions show it", async () => {
    const dataUrl = `data:image/png;base64,${"B".repeat(5000)}`;
    const { config, samples } = doc();
    const withLogo = (headline: string) => {
      return { samples, config: { ...config, brand: { ...config.brand, logo: { id: "l", name: "l.png", mime: "image/png", dataUrl } }, content: { ...config.content, headline } } };
    };
    await addVersion("a", withLogo("One"), "opened");
    await addVersion("a", withLogo("One"), "download");
    const versions = await addVersion("a", withLogo("Two"), "download");
    expect(versions.map((one) => one.config.content.headline)).toEqual(["Two", "One"]);
    const stored = packVersions(versions);
    expect(Object.keys(stored.files)).toEqual([fingerprint(dataUrl)]);
    expect(unpackVersions(stored)).toEqual(versions);
  });

  it("lets the unnamed versions go first when there are too many", () => {
    const version = (id: string, at: number, why: Version["why"]): Version => ({ id, at, why, name: "", ...doc() });
    const all = [version("d", 4, "download"), version("c", 3, "kept"), version("b", 2, "download"), version("a", 1, "kept")];
    expect(thinned(all, 3).map((one) => one.id)).toEqual(["d", "c", "a"]);
    expect(thinned(all, 1).map((one) => one.id)).toEqual(["c"]);
  });

  it("lists a page once, with its newest name", async () => {
    await notePage({ id: "a", name: "Old", at: 1, size: 1 });
    await notePage({ id: "b", name: "Other", at: 2, size: 1 });
    await notePage({ id: "a", name: "New", at: 3, size: 1 });
    expect((await listPages()).map((one) => one.name)).toEqual(["New", "Other"]);
  });
});
