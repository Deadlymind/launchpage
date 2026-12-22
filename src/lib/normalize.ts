// Turns anything that claims to be a page into one that is safe to draw: files
// people import, and drafts that older versions of the app have stored. Every
// field is checked by itself, so one broken value never costs the whole page.
import { baseConfig } from "./defaults";
import { uid } from "./ids";
import {
  BACKDROPS,
  BACKGROUND_KINDS,
  BLOCK_KINDS,
  BUTTON_STYLES,
  COUNTDOWN_STYLES,
  FRAMES,
  HEADLINE_IDS,
  HEADLINE_SCALES,
  LABEL_STYLES,
  LAYOUTS,
  PAGE_TYPE_IDS,
  PARTS,
  PLACEMENTS,
  PROGRESS_STYLES,
  STATUS_LEVELS,
  SURFACE_STYLES,
  TONES,
  type Asset,
  type Block,
  type BlockItem,
  type FontAsset,
  type Headline,
  type PageConfig,
  type PartId,
} from "./types";

type Raw = Record<string, unknown>;

export const LIMITS = { buttons: 4, socials: 12, highlights: 8, links: 6, blocks: 16, items: 24, fonts: 6 } as const;

const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const part = (value: unknown): Raw => (isObject(value) ? value : {});
const text = (value: unknown, fallback: string, longest = 5000): string => {
  const words = typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : fallback;
  return words.length > longest ? Array.from(words).slice(0, longest).join("") : words;
};
const flag = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
const number = (value: unknown, fallback: number, least: number, most: number): number => {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  return Math.min(most, Math.max(least, Number.isFinite(parsed) ? parsed : fallback));
};
const one = <T extends string>(value: unknown, choices: readonly T[], fallback: T): T => (choices.includes(value as T) ? (value as T) : fallback);
const colour = (value: unknown, fallback: string): string => {
  if (typeof value !== "string") return fallback;
  const hex = value.trim().toLowerCase();
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return hex;
  if (/^#[0-9a-f]{3}$/.test(hex)) return `#${[...hex.slice(1)].map((digit) => digit + digit).join("")}`;
  return fallback;
};
const list = (value: unknown, most: number): Raw[] => (Array.isArray(value) ? value.filter(isObject).slice(0, most) : []);

/** Ids tell the entries of a list apart, so each exists once. */
const ids = (prefix: string) => {
  const taken = new Set<string>();
  return (value: unknown): string => {
    let id = typeof value === "string" && /^[\w-]{1,64}$/.test(value) ? value : uid(prefix);
    while (taken.has(id)) id = uid(prefix);
    taken.add(id);
    return id;
  };
};

/** Only files that are inside the project. An address of another site would be loaded by every visitor of the page. */
function asset(value: unknown, kind: "image" | "font", prefix: string): Asset | null {
  if (!isObject(value) || typeof value.dataUrl !== "string") return null;
  const head = /^data:([\w.+-]+\/[\w.+-]+)?[;,]/i.exec(value.dataUrl);
  if (!head) return null;
  // Files without a type, such as some .ico files, carry it only in `mime`.
  const inside = (head[1] ?? "").toLowerCase();
  const mime = inside && inside !== "application/octet-stream" ? inside : text(value.mime, "", 100).toLowerCase();
  if (!(kind === "image" ? /^image\/[\w.+-]+$/ : /^(font|application)\/[\w.+-]*(woff2?|ttf|otf|sfnt|opentype|truetype)[\w.+-]*$/).test(mime)) return null;
  return { id: text(value.id, "", 64) || uid(prefix), name: text(value.name, "", 200), mime, dataUrl: `data:${mime}${value.dataUrl.slice(head[0].length - 1)}` };
}

function blockItem(raw: Raw, id: string): BlockItem {
  return {
    id,
    title: text(raw.title, "", 300),
    text: text(raw.text, ""),
    note: text(raw.note, "", 300),
    price: text(raw.price, "", 60),
    label: text(raw.label, "", 120),
    url: text(raw.url, "", 2000),
    image: asset(raw.image, "image", "img"),
    strong: flag(raw.strong, false),
  };
}

function blocks(value: unknown): Block[] {
  const blockId = ids("bl");
  const itemId = ids("it");
  return list(value, LIMITS.blocks).flatMap((raw): Block[] => {
    if (!BLOCK_KINDS.includes(raw.kind as Block["kind"])) return [];
    return [
      {
        id: blockId(raw.id),
        kind: raw.kind as Block["kind"],
        hidden: flag(raw.hidden, false),
        tone: one(raw.tone, TONES, "page"),
        title: text(raw.title, "", 300),
        text: text(raw.text, "", 20_000),
        items: list(raw.items, LIMITS.items).map((item) => blockItem(item, itemId(item.id))),
      },
    ];
  });
}

/** The known parts in the stored order, each once. Parts an older version did not know follow in their usual place. */
export function partsInOrder(value: unknown): PartId[] {
  const known = Array.isArray(value) ? value.filter((id): id is PartId => PARTS.includes(id as PartId)) : [];
  const order = [...new Set(known)];
  for (const [at, id] of PARTS.entries()) {
    if (order.includes(id)) continue;
    const before = PARTS.slice(0, at).findLast((other) => order.includes(other));
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, id);
  }
  return order;
}

function headlines(value: unknown, shown: unknown, headline: string): Pick<PageConfig, "headlines" | "headline"> {
  const found = new Map<string, Headline>();
  for (const raw of list(value, 9)) {
    if (HEADLINE_IDS.includes(raw.id as Headline["id"]) && !found.has(raw.id as string)) found.set(raw.id as string, { id: raw.id as Headline["id"], text: text(raw.text, "", 400) });
  }
  const all = HEADLINE_IDS.flatMap((id) => found.get(id) ?? []);
  if (all.length < 2) return { headlines: [], headline: "a" };
  const active = found.has(shown as string) ? (shown as Headline["id"]) : all[0].id;
  return { headlines: all.map((one) => (one.id === active ? { ...one, text: headline } : one)), headline: active };
}

/** Whether this can be a page at all, or is some other JSON file. */
const looksLikePage = (value: unknown): value is Raw => isObject(value) && ["brand", "content", "design", "countdown"].filter((key) => isObject(value[key])).length >= 2;

export function normalizeConfig(input: unknown): PageConfig {
  if (!looksLikePage(input)) throw new Error("Not a LaunchPage project file.");
  const base = baseConfig();
  const [brand, content, countdown, form, contact, design, footer, seo] = ["brand", "content", "countdown", "form", "contact", "design", "footer", "seo"].map((key) => part(input[key]));
  const units = part(countdown.units);
  const ground = part(design.background);
  const start = base.design;
  const headline = text(content.headline, base.content.headline, 400);
  const highlight = ids("hl");
  const social = ids("so");
  const button = ids("btn");
  const link = ids("fl");
  const fontId = ids("font");

  const customFonts = list(design.customFonts, LIMITS.fonts).flatMap((raw): FontAsset[] => {
    const file = asset(raw, "font", "font");
    const family = text(raw.family, "", 80).replace(/["\\{}<>;]/g, "").trim();
    return file && family ? [{ ...file, id: fontId(file.id), family }] : [];
  });
  const font = (value: unknown, fallback: string) => text(value, fallback, 80) || fallback;

  return {
    version: 1,
    pageType: one(input.pageType, PAGE_TYPE_IDS, "coming-soon"),
    templateId: text(input.templateId, base.templateId, 60),
    brand: {
      name: text(brand.name, base.brand.name, 200),
      showName: flag(brand.showName, true),
      logo: asset(brand.logo, "image", "img"),
      logoHeight: number(brand.logoHeight, base.brand.logoHeight, 16, 160),
    },
    content: {
      eyebrow: text(content.eyebrow, "", 200),
      headline,
      description: text(content.description, ""),
      showStatus: flag(content.showStatus, false),
      statusMessage: text(content.statusMessage, "", 1000),
      statusLevel: one(content.statusLevel, STATUS_LEVELS, "info"),
      showProgress: flag(content.showProgress, false),
      progress: Math.round(number(content.progress, 50, 0, 100)),
      progressLabel: text(content.progressLabel, base.content.progressLabel, 200),
      showPrice: flag(content.showPrice, false),
      price: text(content.price, "", 60),
      priceNote: text(content.priceNote, "", 300),
      showHighlights: flag(content.showHighlights, false),
      highlights: list(content.highlights, LIMITS.highlights).map((raw) => ({ id: highlight(raw.id), text: text(raw.text, "", 300) })),
    },
    ...headlines(input.headlines, input.headline, headline),
    countdown: {
      enabled: flag(countdown.enabled, base.countdown.enabled),
      target: text(countdown.target, base.countdown.target, 40),
      timezone: text(countdown.timezone, base.countdown.timezone, 80),
      label: text(countdown.label, base.countdown.label, 200),
      showDate: flag(countdown.showDate, true),
      showSeconds: flag(countdown.showSeconds, true),
      units: {
        days: text(units.days, base.countdown.units.days, 40),
        hours: text(units.hours, base.countdown.units.hours, 40),
        minutes: text(units.minutes, base.countdown.units.minutes, 40),
        seconds: text(units.seconds, base.countdown.units.seconds, 40),
      },
      onExpire: one(countdown.onExpire, ["message", "hide", "redirect"], "message"),
      expiredMessage: text(countdown.expiredMessage, base.countdown.expiredMessage, 1000),
      redirectUrl: text(countdown.redirectUrl, "", 2000),
    },
    form: {
      enabled: flag(form.enabled, base.form.enabled),
      endpoint: text(form.endpoint, "", 2000),
      encoding: one(form.encoding, ["form", "json"], "form"),
      submitMode: one(form.submitMode, ["ajax", "native"], "ajax"),
      emailField: text(form.emailField, base.form.emailField, 80),
      includeName: flag(form.includeName, false),
      nameField: text(form.nameField, base.form.nameField, 80),
      placeholder: text(form.placeholder, base.form.placeholder, 200),
      buttonLabel: text(form.buttonLabel, base.form.buttonLabel, 120),
      successMessage: text(form.successMessage, base.form.successMessage, 1000),
      errorMessage: text(form.errorMessage, base.form.errorMessage, 1000),
      privacyNote: text(form.privacyNote, base.form.privacyNote, 1000),
      fallback: one(form.fallback, ["hide", "mailto"], "hide"),
    },
    contact: {
      show: flag(contact.show, base.contact.show),
      email: text(contact.email, "", 300),
      phone: text(contact.phone, "", 100),
      address: text(contact.address, "", 500),
    },
    socials: list(input.socials, LIMITS.socials).map((raw) => ({ id: social(raw.id), platform: text(raw.platform, "website", 40), url: text(raw.url, "", 2000) })),
    socialPlacement: one(input.socialPlacement, PLACEMENTS, "content"),
    buttons: list(input.buttons, LIMITS.buttons).map((raw) => ({
      id: button(raw.id),
      label: text(raw.label, "", 120),
      url: text(raw.url, "", 2000),
      style: one(raw.style, BUTTON_STYLES, "secondary"),
      newTab: flag(raw.newTab, false),
    })),
    parts: partsInOrder(input.parts),
    blocks: blocks(input.blocks),
    design: {
      layout: one(design.layout, LAYOUTS, "centered"),
      background: {
        kind: one(ground.kind, BACKGROUND_KINDS, "solid"),
        color: colour(ground.color, start.background.color),
        gradientFrom: colour(ground.gradientFrom, start.background.gradientFrom),
        gradientVia: colour(ground.gradientVia, start.background.gradientVia),
        useVia: flag(ground.useVia, false),
        gradientTo: colour(ground.gradientTo, start.background.gradientTo),
        gradientAngle: number(ground.gradientAngle, 135, 0, 360),
        gradientRadial: flag(ground.gradientRadial, false),
        image: asset(ground.image, "image", "img"),
        overlayColor: colour(ground.overlayColor, "#000000"),
        overlayOpacity: number(ground.overlayOpacity, 40, 0, 100),
        blur: number(ground.blur, 0, 0, 40),
      },
      animation: one(design.animation, BACKDROPS, "none"),
      animColor1: colour(design.animColor1, start.animColor1),
      animColor2: colour(design.animColor2, start.animColor2),
      animOpacity: number(design.animOpacity, 50, 0, 100),
      animSpeed: number(design.animSpeed, 1, 0.2, 3),
      textColor: colour(design.textColor, start.textColor),
      mutedColor: colour(design.mutedColor, start.mutedColor),
      accentColor: colour(design.accentColor, start.accentColor),
      accentTextColor: colour(design.accentTextColor, start.accentTextColor),
      surfaceColor: colour(design.surfaceColor, start.surfaceColor),
      surfaceOpacity: number(design.surfaceOpacity, start.surfaceOpacity, 0, 100),
      surfaceStyle: one(design.surfaceStyle, SURFACE_STYLES, "outline"),
      radius: number(design.radius, 12, 0, 40),
      headingFont: font(design.headingFont, "inter"),
      bodyFont: font(design.bodyFont, "inter"),
      customFonts,
      headingWeight: number(design.headingWeight, 700, 100, 900),
      headlineScale: one(design.headlineScale, HEADLINE_SCALES, "lg"),
      headingUppercase: flag(design.headingUppercase, false),
      countdownStyle: one(design.countdownStyle, COUNTDOWN_STYLES, "boxes"),
      // What an older project does not say looks as it did then.
      labelStyle: one(design.labelStyle, LABEL_STYLES, "pill"),
      frame: one(design.frame, FRAMES, "none"),
      progressStyle: one(design.progressStyle, PROGRESS_STYLES, "bar"),
    },
    footer: {
      enabled: flag(footer.enabled, true),
      text: text(footer.text, base.footer.text, 1000),
      links: list(footer.links, LIMITS.links).map((raw) => ({ id: link(raw.id), label: text(raw.label, "", 120), url: text(raw.url, "", 2000) })),
      showCredit: flag(footer.showCredit, false),
    },
    seo: {
      title: text(seo.title, "", 300),
      description: text(seo.description, "", 1000),
      lang: /^[a-z]{2,3}(-[a-z\d]{2,8})*$/i.test(text(seo.lang, "")) ? text(seo.lang, "") : "en",
      siteUrl: text(seo.siteUrl, "", 2000),
      favicon: asset(seo.favicon, "image", "img"),
      sharePicture: asset(seo.sharePicture, "image", "img"),
      noindex: flag(seo.noindex, false),
      themeColor: colour(seo.themeColor, base.seo.themeColor),
      customHead: text(seo.customHead, "", 100_000),
    },
  };
}
