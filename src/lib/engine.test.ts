import { afterEach, describe, expect, it } from "vitest";
import { setDictionary } from "@/i18n";
import { BLOCKS, newBlock } from "./blocks";
import { blend, contrast, hexToRgb, readable, rgbToHex } from "./colour";
import { applyPageType, futureTarget } from "./defaults";
import { oldConfig, oldSamples } from "./fixtures/old-project";
import { chooseFaces, type Face, outside, parseRange } from "./font-files";
import { getFont } from "./fonts";
import { normalizeConfig, partsInOrder } from "./normalize";
import { drawPage, fitHeadline, fontNeeds, formState, renderSite, safeUrl } from "./render";
import { fontStack } from "./render/css";
import { fit, guess, type Measure } from "./render/fit";
import { runtimeJs } from "./render/runtime";
import { cardConfig, forSheet, POSTER, renderStill } from "./render/still";
import { editDoc, readOldSamples, textsOf } from "./samples";
import { docFromTemplate, getTemplate, applyTemplateDesign, TEMPLATES } from "./templates";
import { epochToZonedLocal, zonedToEpoch, zonedToIso } from "./timezone";
import type { PageConfig } from "./types";

const page = (id = "minimalist", name?: string): PageConfig => docFromTemplate(id, { name, target: "2031-05-04T09:00" }).config;
const inline = (config: PageConfig) => renderSite(config, { target: "inline" });
const withForm = (config: PageConfig, endpoint = "https://forms.test/f/1"): PageConfig => ({ ...config, form: { ...config.form, enabled: true, endpoint } });

afterEach(() => setDictionary("en", {}));

describe("reading a project file", () => {
  it("refuses what is no page", () => {
    for (const value of [null, 7, "x", [], {}, { hello: "world" }, { config: {} }, { brand: "Acme", content: 3 }]) expect(() => normalizeConfig(value)).toThrow("Not a LaunchPage project file.");
  });

  it("survives broken entries without losing the rest", () => {
    const config = normalizeConfig({
      brand: { name: "Acme", logoHeight: "999" },
      content: { headline: 42, highlights: [null, "x", { text: "One" }, {}], progress: -20, statusLevel: "fatal" },
      design: { layout: "diagonal", textColor: "red", accentColor: "#ABC", radius: 900, background: { kind: "video", blur: "7" } },
      countdown: { onExpire: "explode", units: { days: 5 } },
      buttons: [{}],
      socials: "many",
      blocks: [{ kind: "features", items: [{ title: "A" }, 5] }, { kind: "carousel" }, null],
      parts: ["form", "form", "nothing", "intro"],
    });
    expect(config.brand).toMatchObject({ name: "Acme", logoHeight: 160 });
    expect(config.content).toMatchObject({ headline: "42", progress: 0, statusLevel: "info" });
    expect(config.content.highlights.map((one) => one.text)).toEqual(["One", ""]);
    expect(config.design).toMatchObject({ layout: "centered", textColor: "#111111", accentColor: "#aabbcc", radius: 40 });
    expect(config.design.background).toMatchObject({ kind: "solid", blur: 7 });
    expect(config.countdown).toMatchObject({ onExpire: "message", units: { days: "5", hours: "Hours" } });
    expect(config.buttons).toEqual([expect.objectContaining({ label: "", url: "", style: "secondary", newTab: false })]);
    expect(config.socials).toEqual([]);
    expect(config.blocks.map((block) => [block.kind, block.items.length])).toEqual([["features", 1]]);
    expect(config.parts.indexOf("form")).toBeLessThan(config.parts.indexOf("intro"));
    expect(new Set(config.parts).size).toBe(10);
    expect(() => inline(config)).not.toThrow();
  });

  it("takes pictures from inside the file only", () => {
    const image = (dataUrl: string, mime = "image/png") => normalizeConfig({ brand: { logo: { id: "a", name: "l", mime, dataUrl } }, content: {} }).brand.logo;
    expect(image("https://tracker.test/pixel.png")).toBeNull();
    expect(image("data:text/html;base64,AAAA")).toBeNull();
    expect(image("data:image/png;base64,AAAA")?.dataUrl).toBe("data:image/png;base64,AAAA");
    // An .ico file without a type in its address, as older versions stored it.
    expect(image("data:;base64,AAAA", "image/x-icon")?.dataUrl).toBe("data:image/x-icon;base64,AAAA");
  });

  it("gives entries with the same id different ones", () => {
    const config = normalizeConfig({ brand: {}, content: { highlights: [{ id: "a", text: "1" }, { id: "a", text: "2" }] } });
    expect(new Set(config.content.highlights.map((one) => one.id)).size).toBe(2);
  });

  it("opens a page of the first version and keeps every setting it had", () => {
    const config = normalizeConfig(oldConfig);
    expect(config).toMatchObject(oldConfig);
    // What it could not know yet looks as it did then.
    expect(config).toMatchObject({ blocks: [], headlines: [], design: { labelStyle: "pill", frame: "none", progressStyle: "bar" } });
    expect(config.parts[0]).toBe("intro");
    const { html } = inline(config);
    expect(html).toContain("News for people who pour");
    expect(html).toContain("https://formspree.io/f/teapot");
  });

  it("knows which texts of an old page were samples, except the ones changed since", () => {
    const samples = readOldSamples(normalizeConfig(oldConfig), JSON.stringify(oldSamples));
    expect(samples["content.eyebrow"]).toBe("Early access");
    expect(samples["highlight.hl_1"]).toBe("Priority onboarding");
    expect(samples).not.toHaveProperty("content.headline");
    expect(readOldSamples(normalizeConfig(oldConfig), "{broken")).toEqual({});
  });

  it("comes back the same after a round trip", () => {
    for (const { id } of TEMPLATES) {
      const config = page(id);
      expect(normalizeConfig(JSON.parse(JSON.stringify(config)))).toEqual(config);
    }
  });

  it("puts parts an older version did not know in their usual place", () => {
    expect(partsInOrder(["form", "intro"])).toEqual(["form", "highlights", "buttons", "contact", "social", "intro", "status", "price", "countdown", "progress"]);
    expect(partsInOrder(undefined)[0]).toBe("intro");
  });
});

describe("the page", () => {
  it("asks no other site for anything", () => {
    for (const { id } of TEMPLATES) {
      const { html, css } = inline(page(id));
      expect(html).not.toMatch(/<(link|script|img|iframe)[^>]+(href|src)="https?:/);
      expect(css).not.toMatch(/@import|url\(["']?https?:/);
    }
  });

  it("escapes everything people type", () => {
    const evil = '"><img src=x onerror=alert(1)>';
    const config = page();
    const { html } = inline(
      withForm({
        ...config,
        brand: { ...config.brand, name: evil },
        content: { ...config.content, headline: evil, description: evil, showPrice: true, price: evil, showHighlights: true, highlights: [{ id: "a", text: evil }] },
        buttons: [{ id: "b", label: evil, url: evil, style: "primary", newTab: false }],
        footer: { ...config.footer, text: evil },
        seo: { ...config.seo, title: evil, description: evil },
        blocks: [{ ...newBlock("quote").block, title: evil, text: evil }],
      }),
    );
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x");
  });

  it("never links to a script", () => {
    for (const url of ["javascript:alert(1)", "java\tscript:alert(1)", " JAVASCRIPT:alert(1)", "data:text/html,x", "vbscript:x"]) expect(safeUrl(url)).toBe("#");
    expect(safeUrl("example.com/a")).toBe("https://example.com/a");
    expect(safeUrl("me@example.com")).toBe("mailto:me@example.com");
    expect(safeUrl("terms.pdf")).toBe("terms.pdf");
    expect(safeUrl("./")).toBe("./");
  });

  it("leaves the form out until it has an address", () => {
    const config = withForm(page(), "");
    expect(formState(config)).toBe("missing");
    expect(inline(config).html).not.toContain("<form");
    expect(renderSite(config, { target: "inline", preview: { edit: "x" } }).html).toContain("<form");
    expect(formState(withForm(page(), "formspree"))).toBe("invalid");
    const ready = inline(withForm(page()));
    expect(ready.html).toContain('action="https://forms.test/f/1"');
    expect(ready.js).toContain("initForm");
    const mail = { ...config, form: { ...config.form, fallback: "mailto" as const }, contact: { ...config.contact, email: "hi@tea.test" } };
    expect(inline(mail).html).toContain('href="mailto:hi@tea.test');
  });

  it("carries only the rules and the script it uses", () => {
    const config = page();
    const bare: PageConfig = { ...config, countdown: { ...config.countdown, enabled: false }, form: { ...config.form, enabled: false }, footer: { ...config.footer, enabled: false } };
    const { css, js } = inline(bare);
    expect(js).toBe("");
    for (const name of ["lp-form", "lp-countdown", "lp-contact", "lp-footer{", "lp-block"]) expect(css).not.toContain(name);
    expect(inline(page("minimalist")).css.length).toBeLessThan(8000);
  });

  it("writes one h1 and headings in order", () => {
    const blocks = BLOCKS.map(({ kind }) => newBlock(kind).block);
    const { html } = inline({ ...page(), blocks });
    const levels = [...html.matchAll(/<h([1-6])/g)].map((hit) => Number(hit[1]));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    for (const [at, level] of levels.entries()) if (at) expect(level - levels[at - 1]).toBeLessThanOrEqual(1);
  });

  it("leaves out empty and hidden sections", () => {
    const [features] = [newBlock("features").block];
    const pictures = newBlock("pictures").block;
    const html = (blocks: PageConfig["blocks"]) => inline({ ...page(), blocks }).html;
    expect(html([features])).toContain("lp-b-features");
    expect(html([{ ...features, hidden: true }])).not.toContain("lp-block");
    expect(html([pictures])).not.toContain("lp-block");
  });

  it("holds nothing of what is switched off", () => {
    const one = page();
    const hidden: PageConfig = {
      ...one,
      brand: { ...one.brand, showName: true },
      content: { ...one.content, showStatus: false, statusMessage: "secret 1", showProgress: false, progressLabel: "secret 2", showPrice: false, price: "secret 3", priceNote: "secret 4", showHighlights: false, highlights: [{ id: "h", text: "secret 5" }] },
      countdown: { ...one.countdown, enabled: false, label: "secret 6", expiredMessage: "secret 7", redirectUrl: "https://secret.test/8" },
      form: { ...one.form, enabled: false, endpoint: "https://secret.test/9", privacyNote: "secret 10", successMessage: "secret 11" },
      contact: { show: false, email: "secret@12.test", phone: "secret 13", address: "secret 14" },
      footer: { ...one.footer, enabled: false, text: "secret 15", links: [{ id: "l", label: "secret 16", url: "https://secret.test/16" }] },
      headlines: [{ id: "a", text: one.content.headline }, { id: "b", text: "secret 17" }],
    };
    for (const target of ["inline", "zip"] as const) {
      const site = renderSite(hidden, { target });
      expect([site.html, site.css, site.js].join("\n").match(/secret[ @.a-z/]*\d+/g)).toBeNull();
    }
  });

  it("follows the order of the parts", () => {
    const config = withForm(page("gradient"));
    const at = (parts: PageConfig["parts"]) => {
      const { html } = inline({ ...config, parts });
      return html.indexOf("<form") - html.indexOf("<section class=\"lp-countdown");
    };
    expect(at(partsInOrder(["intro", "countdown", "form"]))).toBeGreaterThan(0);
    expect(at(partsInOrder(["intro", "form", "countdown"]))).toBeLessThan(0);
  });

  it("writes the headline into both places when several are compared", () => {
    const config: PageConfig = { ...withForm(page()), headlines: [{ id: "a", text: "One" }, { id: "b", text: "Two" }], headline: "b" };
    expect(inline(config).html).toContain('name="version" value="B"');
    expect(inline(withForm(page())).html).not.toContain('name="version"');
  });

  it("runs from right to left in Arabic", () => {
    const config = page();
    const { html } = inline({ ...config, seo: { ...config.seo, lang: "ar" } });
    expect(html).toContain('<html lang="ar" dir="rtl">');
  });

  it("hides the countdown where scripts are off, and shows none for an impossible date", () => {
    const config = page();
    expect(inline(config).html).toContain("<noscript>");
    expect(inline({ ...config, countdown: { ...config.countdown, target: "2031-02-31T09:00" } }).html).not.toContain('data-lp-countdown data-target');
  });

  it("puts pictures and fonts beside the page in the ZIP, and into the page otherwise", () => {
    const config = page();
    const logo = { id: "l", name: "logo.png", mime: "image/png", dataUrl: "data:image/png;base64,AAAA" };
    const fonts = [{ family: "Inter", weight: "800", range: "U+0-FF", mime: "font/woff2", dataUrl: "data:font/woff2;base64,BBBB" }];
    const branded = { ...config, brand: { ...config.brand, logo }, seo: { ...config.seo, sharePicture: { ...logo, mime: "image/jpeg" }, siteUrl: "https://tea.test/soon" } };
    const zip = renderSite(branded, { target: "zip", fonts });
    expect(zip.files.map((file) => file.path).sort()).toEqual(["assets/fonts/inter.woff2", "assets/images/logo.png", "assets/images/share.jpg", "favicon.svg"]);
    expect(zip.html).toContain('content="https://tea.test/soon/assets/images/share.jpg"');
    expect(zip.css).toContain('url("../../assets/fonts/inter.woff2")');
    const single = renderSite(branded, { target: "inline", fonts });
    expect(single.files).toEqual([]);
    expect(single.html).toContain("data:font/woff2;base64,BBBB");
    // One file cannot carry a picture that other sites would find.
    expect(single.html).not.toContain("og:image");
  });

  it("names the web fonts it needs, and none for the fonts of the device", () => {
    expect(fontNeeds(page("product-launch"))).toEqual([
      { family: "Unbounded", weights: [800] },
      { family: "Outfit", weights: [400, 600] },
    ]);
    const config = page();
    expect(fontNeeds({ ...config, design: { ...config.design, headingFont: "system-serif", bodyFont: "system-sans" } })).toEqual([]);
  });

  it("has a script without errors in every combination", () => {
    for (const countdown of [true, false]) {
      for (const form of [true, false]) {
        for (const preview of [true, false]) expect(() => new Function(runtimeJs({ countdown, form, year: true, preview }))).not.toThrow();
      }
    }
    const edited = renderSite(page(), { target: "inline", preview: { edit: "abc" } }).html;
    const scripts = [...edited.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((hit) => hit[1]);
    expect(scripts.length).toBe(2);
    for (const script of scripts) expect(() => new Function(script)).not.toThrow();
  });
});

describe("a picture of the page", () => {
  it("does nothing: no link, field, heading or script", () => {
    for (const { id } of TEMPLATES) {
      const still = renderStill(withForm(page(id)), POSTER);
      expect(still).not.toMatch(/<(a|input|button|form|h1|h2|h3|script)[\s>]/);
      expect(still).toContain("lp-sheet");
    }
  });

  it("sets an address that is a link on the page the same way", () => {
    const { html, css } = drawPage(page("domain"), { target: "inline", mode: "still" });
    expect(html).toMatch(/<ul class="lp-contact"[^>]*><li><span><svg/);
    expect(css).toMatch(/\.lp-contact li>:only-child\{display:inline-flex/);
    expect(css).not.toMatch(/\.lp-contact[^{}]* a[,{]/);
  });

  it("reacts to its sheet instead of the window", () => {
    expect(forSheet("a{width:5vw;height:10dvh}@media (max-width:760px){a{position:fixed}}")).toBe("a{width:5cqw;height:10cqh}@container sheet (max-width:760px){a{position:absolute}}");
    // Letters inside a picture are left alone.
    expect(forSheet('a{background:url("data:image/svg+xml,7vw")}')).toContain("7vw");
    for (const { id } of TEMPLATES) expect(renderStill(page(id), POSTER).replace(/url\("data:[^"]*"\)/g, "")).not.toMatch(/\d[sld]?v[wh]\b|@media \(max-width/);
  });

  it("puts the name, the headline and the date on the card", () => {
    const card = cardConfig(page("minimalist", "Teapot"));
    const { html } = drawPage(card, { target: "inline", mode: "still" });
    expect(html).toContain("4 May 2031");
    expect(html.replace(/<[^>]+>/g, "")).toContain("Teapot opens soon");
    expect(html).not.toContain("lp-countdown");
  });
});

describe("a headline that fills the page", () => {
  const letters: Measure = (text) => Array.from(text).length * 0.5;
  const lines = (fitted: ReturnType<typeof fit>, cuts: string[]) =>
    fitted.words.reduce<string[]>((all, word) => {
      if (!all.length || (word.cut && cuts.includes(word.cut))) all.push(word.text);
      else all[all.length - 1] += word.glue + word.text;
      return all;
    }, []);

  it("breaks into the lines that let it be printed largest", () => {
    const fitted = fit("Nightbus opens soon", letters);
    expect(lines(fitted, ["wide", "both"])).toEqual(["Nightbus", "opens soon"]);
    expect(lines(fitted, ["narrow", "both"])).toEqual(["Nightbus", "opens", "soon"]);
    expect(fitted.wide.width).toBe(5);
    expect(fitted.narrow.width).toBe(4);
  });

  it("keeps the line breaks somebody typed", () => {
    expect(lines(fit("One\ntwo three", letters), ["wide", "both"])).toEqual(["One", "two three"]);
  });

  it("keeps a number with the word it belongs to", () => {
    const { words } = fit("Bakery No. 4 is being built", letters);
    expect(words.map((word) => word.text)).toEqual(["Bakery", "No.\u00a04", "is", "being", "built"]);
    // A year or a price is a word of its own.
    expect(fit("Open in 2031", letters).words).toHaveLength(3);
    expect(fit("Toaster 2 and 3D glasses", letters).words.map((word) => word.text)).toEqual(["Toaster\u00a02", "and", "3D", "glasses"]);
  });

  it("begins no line with a sign that stands alone, as French has them", () => {
    const words = (text: string) => fit(text, letters).words.map((word) => word.text);
    expect(words("En construction\u202f: Nightbus")).toEqual(["En", "construction\u202f:", "Nightbus"]);
    expect(words("Bientôt : Nightbus !")).toEqual(["Bientôt\u00a0:", "Nightbus\u00a0!"]);
    expect(words("Le café « Lune » ouvre")).toEqual(["Le", "café", "«\u00a0Lune\u00a0»", "ouvre"]);
    expect(words("Nightbus – soon, at :noon")).toEqual(["Nightbus\u00a0–", "soon,", "at", ":noon"]);
  });

  it("never gets wider than its longest word allows, in no size", () => {
    const config = page();
    const word = "Donaudampfschifffahrtsgesellschaft";
    const css = drawPage({ ...config, content: { ...config.content, headline: `Die ${word} legt ab` }, design: { ...config.design, headlineScale: "lg" } }, { target: "inline", measure: letters }).css;
    // Each letter is half as wide as it is high here, less the 0.042 that a sans serif is set closer.
    expect(css).toContain(`--lp-word:${(word.length * (0.5 - 0.042)).toFixed(3)}`);
    expect(css).toContain("calc(98cqi/var(--lp-word))");
    // Japanese has no spaces: a line can be broken between its words.
    const japanese = drawPage({ ...config, content: { ...config.content, headline: "新しい店が開きます新しい店が開きます" }, design: { ...config.design, headlineScale: "lg" } }, { target: "inline", measure: letters }).css;
    expect(Number(/--lp-word:([\d.]+)/.exec(japanese)?.[1])).toBeLessThan(3);
  });

  it("keeps the words under the numbers whole and at least 12 px high", () => {
    for (const [word, letterCount] of [["Seconds", 7], ["Sekunden", 8], ["Augenblicke der Ruhe", 11]] as const) {
      const config = page("startup");
      const { css } = drawPage({ ...config, countdown: { ...config.countdown, units: { ...config.countdown.units, seconds: word } } }, { target: "inline" });
      const limit = Number(/@container \(max-width:(\d+)px\)\{\.lp-cd-units\{--lp-n:2/.exec(css)?.[1]);
      const [, pad, wide] = /\.lp-cd-cap\{font-size:clamp\(\.62rem,calc\(\((?:min\(100cqi,\d+em\)|100cqi)\/var\(--lp-n\) - (\d+)px\)\/([\d.]+)\),1rem\)/.exec(css)?.map(Number) ?? [];
      // Plus Jakarta Sans is 0.468 em wide on average. A word may be a third wider than that and still has to fit.
      expect(wide).toBeGreaterThanOrEqual(letterCount * 0.468 * 1.33);
      const sizeIn = (width: number, columns: number) => (width / columns - pad) / wide;
      expect(sizeIn(limit + 1, 4)).toBeGreaterThanOrEqual(12);
      expect(sizeIn(limit - 8, 4)).toBeLessThan(12);
      expect(sizeIn(250, 2)).toBeGreaterThanOrEqual(12);
    }
  });

  it("splits Japanese between words, not inside them", () => {
    const text = "新しい店が開きます";
    const fitted = fit(text, (part) => Array.from(part).length);
    expect(fitted.words.map((word) => word.glue + word.text).join("").trim()).toBe(text);
    expect(fitted.words.length).toBeGreaterThan(2);
  });

  const ruleOf = (config: PageConfig) => /\.lp-headline\{[^}]*\}/.exec(drawPage(config, { target: "inline", measure: letters }).css)?.[0] ?? "";

  it("sets a name in Latin letters the same on a page in any language", () => {
    const config = page("minimalist", "Nightbus");
    const english = ruleOf(config);
    expect(english).toContain("line-height:0.9;letter-spacing:-0.042em");
    for (const lang of ["ar", "ur", "hi", "bn", "ru"]) expect(ruleOf({ ...config, seo: { ...config.seo, lang } }), lang).toBe(english);
  });

  it("leaves joined letters as they are, measures them so, and gives their lines room", () => {
    const config = page();
    for (const [headline, longest] of [["نفتح أبوابنا قريبا", 7], ["हम जल्द खुल रहे हैं", 5], ["আমরা শীঘ্রই খুলছি", 6]] as const) {
      const { css } = drawPage({ ...config, content: { ...config.content, headline } }, { target: "inline", measure: letters });
      expect(ruleOf({ ...config, content: { ...config.content, headline } })).toContain("line-height:1.3;letter-spacing:0em");
      expect(Number(/--lp-fn:([\d.]+)/.exec(css)?.[1]), headline).toBeGreaterThanOrEqual(longest * 0.5);
    }
    expect(ruleOf({ ...config, content: { ...config.content, headline: "Tiệm bánh sắp mở cửa" } })).toContain("line-height:1.12;letter-spacing:-0.042em");
    // Three lines that are 1.3 high take as much of the page as 4.33 that are 0.9 high.
    expect(fit("One\ntwo\nthree", letters, 1.3).narrow.lines).toBe(4.33);
    expect(fit("One\ntwo\nthree", letters, 0.9).narrow.lines).toBe(3);
  });

  it("puts a plain Arabic type behind the typeface, not in its place", () => {
    const config = page();
    expect(fontStack("inter", { ...config, seo: { ...config.seo, lang: "ar" } })).toBe('"Inter", "Noto Sans Arabic", Tahoma, Arial, system-ui, sans-serif');
    expect(fontStack("inter", { ...config, brand: { ...config.brand, name: "مخبز الصباح" } })).toContain('"Inter", "Noto Sans Arabic"');
    expect(fontStack("inter", config)).toBe('"Inter", system-ui, sans-serif');
  });

  it("asks for bold letters where the poster typeface has none of its own", () => {
    const css = (id: string) => drawPage(page(id), { target: "inline" }).css;
    // Bebas Neue exists in one weight, which must not be made fatter.
    expect(css("construction")).toMatch(/--lp-weight:700;[^]*overflow-wrap:break-word;font-synthesis:none\}/);
    expect(fontNeeds(page("construction")).find((one) => one.family === "Bebas Neue")?.weights).toEqual([400]);
    expect(css("luxury")).toContain("--lp-weight:600;");
    expect(css("luxury")).not.toContain("font-synthesis");
  });

  it("prints upright digits, and reckons with their width", () => {
    const { css } = drawPage(page("luxury"), { target: "inline" });
    expect(css).toContain(".lp-body,.lp-body *{font-variant-numeric:lining-nums}");
    expect(css).toContain(".lp-cd-units *,.lp-progress-head strong{font-variant-numeric:lining-nums tabular-nums}");
    // Measured in Chrome at their boldest: an upright 0 is 0.707 em wide in Raleway, 0.668 in Playfair Display, 0.50 in Cormorant Garamond.
    for (const [id, wide] of [["raleway", 0.707], ["playfair", 0.668], ["cormorant", 0.5]] as const) expect(guess(getFont(id), Math.max(...getFont(id).weights))("0"), id).toBeGreaterThanOrEqual(wide);
  });

  it("knows how much of a text the typeface has no letters for", () => {
    const latin = [[0, 0xff]] as const;
    expect(outside(latin, "Nightbus opens soon")).toBe(0);
    expect(outside(latin, "Привіт")).toBe(1);
    expect(outside(latin, "Tea чай")).toBe(0.5);
    // As wide as high in every typeface.
    expect(outside(latin, "近日公開")).toBe(0);
    expect(outside([], "Tea")).toBe(1);
  });

  it("sets long sentences in the usual size", () => {
    const config = page();
    const long = "This is a much longer sentence that somebody wrote because the poster looked as if it could take one more word";
    expect(fitHeadline({ ...config, content: { ...config.content, headline: long } })).toBeNull();
    expect(fitHeadline(config)).not.toBeNull();
  });
});

describe("samples", () => {
  it("follow the name until somebody writes over them", () => {
    let doc = docFromTemplate("minimalist");
    expect(doc.config.content.headline).toBe("Nightbus opens soon");
    doc = editDoc(doc, (config) => ({ ...config, brand: { ...config.brand, name: "Teapot" } }));
    expect(doc.config.content.headline).toBe("Teapot opens soon");
    expect(doc.config.footer.text).toBe("© {year} Teapot. All rights reserved.");
    expect(doc.samples).not.toHaveProperty("brand.name");
    doc = editDoc(doc, (config) => ({ ...config, content: { ...config.content, headline: "Kettle's on" } }));
    doc = editDoc(doc, (config) => ({ ...config, brand: { ...config.brand, name: "Cup" } }));
    expect(doc.config.content.headline).toBe("Kettle's on");
    expect(doc.config.seo.title).toBe("Cup opens soon");
  });

  it("speak the language of the visitor", () => {
    setDictionary("de", { "{name} opens soon": "{name} öffnet bald", Days: "Tage" });
    const doc = docFromTemplate("minimalist", { name: "Teekanne" });
    expect(doc.config.content.headline).toBe("Teekanne öffnet bald");
    expect(doc.config.countdown.units.days).toBe("Tage");
    expect(doc.config.seo.lang).toBe("de");
  });

  it("stay when another kind of page is chosen, if somebody wrote them", () => {
    const doc = editDoc(docFromTemplate("minimalist"), (config) => ({ ...config, content: { ...config.content, headline: "Mine" } }));
    const next = editDoc(doc, () => applyPageType(doc, "maintenance"));
    expect(next.config.content.headline).toBe("Mine");
    expect(next.config.content.description).toContain("engine parts");
    expect(next.config.content.showProgress).toBe(true);
    expect(next.config.seo.noindex).toBe(true);
    expect(editDoc(doc, () => applyPageType(doc, "maintenance", { everything: true })).config.content.headline).toBe("Nightbus will be right back");
  });

  it("know every text of a new section", () => {
    for (const { kind } of BLOCKS) {
      const { block, samples } = newBlock(kind);
      const texts = textsOf({ ...page(), blocks: [block] });
      for (const [place, key] of Object.entries(samples)) expect(texts.get(place)).toBe(key);
    }
  });
});

describe("templates", () => {
  it("keep photos and fonts somebody brought along", () => {
    const image = { id: "i", name: "p.jpg", mime: "image/jpeg", dataUrl: "data:image/jpeg;base64,AAAA" };
    const font = { ...image, id: "f", mime: "font/woff2", family: "Mine" };
    const config = page();
    const mine: PageConfig = { ...config, design: { ...config.design, customFonts: [font], background: { ...config.design.background, kind: "image", image } } };
    const next = applyTemplateDesign(mine, getTemplate("luxury"));
    expect(next.design.background).toMatchObject({ kind: "image", image });
    expect(next.design.customFonts).toEqual([font]);
    expect(next.design.headingFont).toBe("cormorant");
    expect(next.content).toBe(mine.content);
  });

  it("carry the name in every headline", () => {
    for (const { id } of TEMPLATES) expect(page(id, "Teapot").content.headline).toContain("Teapot");
  });
});

describe("time", () => {
  it("means the same moment in every zone, also around the clock change", () => {
    expect(zonedToIso("2031-05-04T09:00", "Europe/Vienna")).toBe("2031-05-04T07:00:00.000Z");
    expect(zonedToIso("2031-01-04T09:00", "Europe/Vienna")).toBe("2031-01-04T08:00:00.000Z");
    expect(epochToZonedLocal(zonedToEpoch("2031-05-04T09:00", "Asia/Tokyo"), "Asia/Tokyo")).toBe("2031-05-04T09:00");
    expect(futureTarget(2, "UTC", Date.UTC(2031, 0, 1, 10, 20))).toBe("2031-01-01T13:00");
    // Days are counted on the calendar of the page: it is already 1 March in Tokyo, and the clock changes in Vienna on 30 March.
    expect(futureTarget(24 * 7, "Asia/Tokyo", Date.UTC(2031, 1, 28, 20))).toBe("2031-03-08T09:00");
    expect(futureTarget(24 * 30, "Europe/Vienna", Date.UTC(2031, 2, 10, 22, 30), "18:30")).toBe("2031-04-09T18:30");
  });

  it("refuses dates that do not exist", () => {
    for (const date of ["2031-02-31T09:00", "2031-13-01T09:00", "2031-01-01T25:00", "", "soon"]) expect(zonedToEpoch(date, "UTC")).toBeNaN();
  });
});

describe("colours and fonts", () => {
  it("measures contrast as the rule does", () => {
    expect(contrast(hexToRgb("#000"), hexToRgb("#fff"))).toBeCloseTo(21);
    expect(contrast(hexToRgb("#767676"), hexToRgb("#ffffff"))).toBeCloseTo(4.54, 1);
    expect(rgbToHex(blend([0, 0, 0], [255, 255, 255], 0.5))).toBe("#808080");
  });

  it("finds the nearest colour that can be read", () => {
    const grounds = [hexToRgb("#ffffff")];
    const next = readable("#ff8a00", grounds, 4.5) ?? "";
    expect(contrast(hexToRgb(next), grounds[0])).toBeGreaterThanOrEqual(4.5);
    expect(readable("#111111", grounds, 4.5)).toBe("#111111");
    expect(readable("#808080", [hexToRgb("#000000"), hexToRgb("#ffffff")], 4.7)).toBeNull();
  });

  it("takes only the font files whose letters occur", () => {
    const face = (weight: string, range: string, url: string): Face => ({ family: "Inter", weight, range, style: "normal", url });
    const faces = [face("400", "U+0-FF", "latin-400"), face("800", "U+0-FF", "latin-800"), face("800", "U+400-4FF", "cyrillic-800"), face("500", "U+0-FF", "latin-500")];
    expect(chooseFaces(faces, [{ family: "Inter", weights: [800] }], "Hello").map((one) => one.url)).toEqual(["latin-800"]);
    expect(chooseFaces(faces, [{ family: "Inter", weights: [800] }], "Привіт").map((one) => one.url)).toEqual(["latin-800", "cyrillic-800"]);
    expect(parseRange("U+0-FF, U+4??, U+131")).toEqual([[0, 255], [0x400, 0x4ff], [0x131, 0x131]]);
  });
});
