// One renderer for every place a page appears: the file people download, the
// workspace, the posters on the wall and the picture for sharing.
import { locale, t } from "@/i18n";
import { safeColor } from "../colour";
import type { FontFile, FontNeed } from "../font-files";
import { CUSTOM_FONT_PREFIX, getFont, nearestWeight } from "../fonts";
import { zonedToEpoch } from "../timezone";
import type { Asset, PageConfig, PartId } from "../types";
import { backgroundHtml } from "./backdrops";
import { blocksHtml } from "./blocks";
import { type Context, esc } from "./context";
import { buildCss, leading, tracking } from "./css";
import { EDIT_CSS, editJs } from "./edit-script";
import { fit, guess, type Measure, wordsOf } from "./fit";
import { brandHtml, descriptionHtml, drawPart, footerHtml, headlineHtml, headlineOf, labelHtml, remaining, socialHtml } from "./parts";
import { runtimeJs } from "./runtime";
import { extFor, isValidEndpoint, slug } from "./urls";

export { formState } from "./parts";
export { isValidEndpoint, safeUrl } from "./urls";
export type { Measure } from "./fit";

export interface OutputFile {
  path: string;
  /** Either a data URL or plain text. */
  dataUrl?: string;
  text?: string;
}

export interface DrawOptions {
  /** inline: everything in one file. zip: stylesheet, script, pictures and fonts next to it. */
  target: "inline" | "zip";
  mode?: Context["mode"];
  /** Files of the web fonts the page uses. Without them it appears in the fonts of the device. */
  fonts?: readonly FontFile[];
  measure?: Measure;
  now?: number;
}

export interface Drawn {
  /** What stands in the body: the background and the page. */
  html: string;
  css: string;
  /** The @font-face rules, kept apart because they are large and rarely change. */
  fontFaces: string;
  files: OutputFile[];
  lang: string;
  dir: "ltr" | "rtl";
  needs: { countdown: boolean; form: boolean; year: boolean };
}

export const pageDirection = (language: string): "ltr" | "rtl" => (/^(ar|ur|fa|he|ps|sd|dv|yi|ckb)(?:-|$)/i.test(language || locale()) ? "rtl" : "ltr");

/** The web fonts of a page, and the weights it prints. Uploaded fonts are in the project already. */
export function fontNeeds(config: PageConfig): FontNeed[] {
  const { headingFont, bodyFont, headingWeight } = config.design;
  const needs = new Map<string, Set<number>>();
  const add = (id: string, weights: number[]) => {
    const font = id.startsWith(CUSTOM_FONT_PREFIX) ? undefined : getFont(id);
    if (!font?.family) return;
    const known = needs.get(font.family) ?? new Set<number>();
    for (const weight of weights) known.add(nearestWeight(font.weights, weight));
    needs.set(font.family, known);
  };
  add(headingFont, [headingWeight]);
  add(bodyFont, [400, 600]);
  return [...needs].map(([family, weights]) => ({ family, weights: [...weights].sort((a, b) => a - b) }));
}

/** How wide the heading font sets a text. */
const headingWidth = ({ design }: PageConfig, measure: Measure | undefined): Measure =>
  measure ?? guess(design.headingFont.startsWith(CUSTOM_FONT_PREFIX) ? { id: "", category: "sans", width: 0.5 } : getFont(design.headingFont), design.headingWeight);

/** The same for the headline, with the spacing the stylesheet gives it. */
function setWidth(config: PageConfig, measure: Measure | undefined): Measure {
  const { headingUppercase } = config.design;
  const letters = headingWidth(config, measure);
  const space = tracking(config);
  return (text) => Math.max(0.2, letters(headingUppercase ? text.toUpperCase() : text) + Array.from(text).length * space);
}

/** The headline as large as the page is wide. Whole sentences are set in the usual size instead. */
export function fitHeadline(config: PageConfig, measure?: Measure) {
  const text = headlineOf(config);
  return config.design.headlineScale === "fit" && text.split(/\s+/).length <= 14 ? fit(text, setWidth(config, measure), leading(config)) : null;
}

/** The widest word of the headline in em: no line can be narrower. */
export function longestWord(config: PageConfig, measure?: Measure): number {
  return Math.max(...wordsOf(headlineOf(config)).map(setWidth(config, measure)));
}

const beside: Partial<Record<PageConfig["design"]["layout"], readonly PartId[]>> = {
  split: ["countdown", "form"],
  poster: ["status", "countdown", "progress", "form", "highlights"],
  halves: ["status", "price", "countdown", "progress", "form", "buttons"],
};

function firstScreen(ctx: Context): string {
  const { config } = ctx;
  const { layout } = config.design;
  const label = labelHtml(ctx);
  const headline = headlineHtml(ctx);
  const description = descriptionHtml(ctx);
  const drawn = new Map(config.parts.map((id) => [id, id === "intro" ? `<div class="lp-intro">${label}${headline}${description}</div>` : drawPart[id](ctx)]));
  const second = beside[layout] ?? [];
  const parts = (keep: (id: PartId) => boolean) =>
    config.parts
      .filter(keep)
      .map((id) => drawn.get(id))
      .filter(Boolean)
      .join("\n");
  const main = parts((id) => !second.includes(id) && (id !== "intro" || (layout !== "poster" && layout !== "halves")));
  const side = parts((id) => second.includes(id));
  const reveal = ctx.mode === "page" ? " lp-reveal" : "";

  const brand = brandHtml(ctx);
  const socials = config.socialPlacement === "header" ? socialHtml(ctx) : "";
  if (brand || socials) ctx.parts.add("header");
  const header = brand || socials ? `<header class="lp-header${socials ? "" : " lp-solo"}">${brand}${socials}</header>\n` : "";

  switch (layout) {
    case "halves":
      return `<main class="lp-first lp-halves"><div class="lp-half lp-half-a">${header}<div class="lp-stack${reveal}"><div class="lp-intro">${label}${headline}${description}</div>${main}</div></div><div class="lp-half lp-half-b">${side}</div></main>`;
    case "poster":
      return `<div class="lp-first">${header}<main class="lp-main"><div class="lp-top${reveal}">${label}${headline}</div><div class="lp-cols">${description || main ? `<div class="lp-stack">${description}${main}</div>` : ""}${side ? `<div class="lp-stack">${side}</div>` : ""}</div></main></div>`;
    case "split":
      return `<div class="lp-first">${header}<main class="lp-main">${
        side ? `<div class="lp-split"><div class="lp-stack${reveal}">${main}</div><div class="lp-aside lp-panel lp-stack">${side}</div></div>` : `<div class="lp-stack${reveal}">${main}</div>`
      }</main></div>`;
    default:
      return `<div class="lp-first">${header}<main class="lp-main"><div class="${layout === "card" ? "lp-panel " : ""}lp-stack${reveal}">${main}</div></main></div>`;
  }
}

/** The widest word of the prices in em. A price is one word, and a long one has to get smaller. */
function widestPrice(prices: readonly string[], measure: Measure): number {
  return Math.max(0.2, ...prices.flatMap((price) => price.split(/[^\S\u00a0]+/)).map(measure));
}

/** Guesses how wide the text font sets a text, a little too wide rather than too narrow: a letter too many would break a word. */
function textWidth({ design: { bodyFont } }: PageConfig): Measure {
  const font = bodyFont.startsWith(CUSTOM_FONT_PREFIX) ? { category: "sans", width: 0.5 } : getFont(bodyFont);
  const letter = font.category === "mono" ? font.width : font.width * 1.35;
  return (text) => Array.from(text).reduce((sum, one) => sum + ((one.codePointAt(0) ?? 0) > 0x2e80 ? 1.05 : letter), 0);
}

/** The width in pixels that the fields and the button of the form need to stand side by side. */
const formRow = (config: PageConfig): number => Math.ceil((config.form.includeName ? 340 : 190) + textWidth(config)(config.form.buttonLabel.trim() || t("Subscribe")) * 17 + 56);

/** How much room the numbers of the countdown need. `letters` measures without spacing, the stylesheet sets them closer by 0.03 em. */
function countOf(config: PageConfig, now: number, letters: Measure) {
  const { countdown } = config;
  const units = countdown.showSeconds ? 4 : 3;
  const [days] = remaining(zonedToEpoch(countdown.target, countdown.timezone) || now, now, countdown.showSeconds);
  const digits = Math.max(2, days.length);
  const number = Math.max(...["0", "4", "8"].map((digit) => letters(digit.repeat(digits)))) * 1.02 - 0.03 * digits;
  const wide = textWidth(config);
  const { days: d, hours, minutes, seconds } = countdown.units;
  const captions = [d, hours, minutes, ...(countdown.showSeconds ? [seconds] : [])];
  return { units, number, caption: Math.max(...captions.flatMap((one) => one.split(/\s+/)).map(wide)), captions: captions.reduce((sum, one) => sum + wide(one), 0) };
}

function fontFace(family: string, address: string, weight: string, range = ""): string {
  return `@font-face{font-family:"${family.replace(/["\\]/g, "")}";src:url("${address}");font-weight:${weight};font-display:swap${range ? `;unicode-range:${range}` : ""}}`;
}

/** Draws the page. Everything else in this file puts the result into a document. */
export function drawPage(config: PageConfig, options: DrawOptions): Drawn {
  const { target, mode = "page" } = options;
  const inline = target === "inline";
  const now = options.now ?? Date.now();
  const files: OutputFile[] = [];
  const { design } = config;

  const store = (path: string, asset: Pick<Asset, "dataUrl">): string => {
    if (!files.some((file) => file.path === path)) files.push({ path, dataUrl: asset.dataUrl });
    return path;
  };
  const picture = (asset: Asset, name: string) => (inline ? asset.dataUrl : store(`assets/images/${name}.${extFor(asset)}`, asset));

  const photo = design.background.kind === "image" ? design.background.image : null;
  const photoUrl = photo ? (inline ? photo.dataUrl : `../../${picture(photo, "background")}`) : undefined;

  const names = new Set<string>();
  const fontPath = (family: string, extension: string) => {
    let name = slug(family, "font");
    for (let next = 2; names.has(name); next += 1) name = `${slug(family, "font")}-${next}`;
    names.add(name);
    return `assets/fonts/${name}.${extension}`;
  };
  const faces = [
    ...design.customFonts
      .filter((font) => [design.headingFont, design.bodyFont].includes(CUSTOM_FONT_PREFIX + font.id))
      .map((font) => fontFace(font.family, inline ? font.dataUrl : `../../${store(fontPath(font.family, extFor(font)), font)}`, "100 900")),
    ...(options.fonts ?? []).map((font) => fontFace(font.family, inline ? font.dataUrl : `../../${store(fontPath(font.family, "woff2"), font)}`, font.weight, font.range)),
  ];

  const measure = setWidth(config, options.measure);
  const letters = headingWidth(config, options.measure);
  const plans = config.blocks.flatMap(({ hidden, kind, items }) => (!hidden && kind === "prices" ? items.map((item) => item.price) : []));
  const ctx: Context = { config, mode, now, measure, fitted: fitHeadline(config, options.measure), parts: new Set(), blocks: new Set(), notices: mode === "edit", file: picture };
  const first = firstScreen(ctx);
  const blocks = blocksHtml(ctx);
  const footer = footerHtml(ctx);
  const html = `${backgroundHtml(design, photo !== null)}\n<div class="lp-page">\n${first}\n${blocks}${footer}\n</div>`;
  const css = buildCss(config, { parts: ctx.parts, blocks: ctx.blocks, fitted: ctx.fitted, word: longestWord(config, options.measure), price: widestPrice([config.content.price], letters), plan: widestPrice(plans, letters), formRow: formRow(config), count: countOf(config, now, letters), photo: photoUrl, fontFaces: "", notices: ctx.notices });
  return {
    html,
    css,
    fontFaces: faces.join("\n"),
    files,
    lang: config.seo.lang || locale(),
    dir: pageDirection(config.seo.lang),
    needs: { countdown: ctx.parts.has("countdown"), form: html.includes("data-lp-form"), year: html.includes("data-lp-year") },
  };
}

/** The first letter of the name in the colours of the page, for a page without an icon of its own. */
export function letterIcon(config: PageConfig): string {
  // By code point: the first half of an emoji cannot be written into an address.
  const letter = (Array.from((config.brand.name || "L").trim())[0] || "L").toUpperCase();
  const { accentColor, accentTextColor, radius } = config.design;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${Math.min(32, Math.round(radius * 0.8))}" fill="${safeColor(accentColor, "#111111")}"/><text x="32" y="34" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="40" font-weight="800" fill="${safeColor(accentTextColor, "#ffffff")}">${esc(letter)}</text></svg>`;
}

export interface RenderOptions extends DrawOptions {
  /** Shown inside the app. `edit` is the token of the workspace, `from` a moved clock. */
  preview?: { edit?: string; from?: number | null };
}

export interface RenderResult {
  html: string;
  css: string;
  js: string;
  /** Files that stand next to the page in the ZIP. Empty for a single file. */
  files: OutputFile[];
}

/** The web address of a file next to the page. */
function besidePage(siteUrl: string, path: string): string {
  const base = /\.[a-z]+$/i.test(new URL(siteUrl).pathname) || siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  return new URL(path, base).href;
}

export const SHARE_FILE = "assets/images/share";

export function renderSite(config: PageConfig, options: RenderOptions): RenderResult {
  const inline = options.target === "inline";
  const editing = options.preview?.edit;
  const drawn = drawPage(config, { ...options, mode: editing ? "edit" : "page" });
  const { files } = drawn;
  const { seo, brand, design } = config;
  const css = `${drawn.fontFaces ? `${drawn.fontFaces}\n` : ""}${drawn.css}`;
  const js = runtimeJs(editing ? { countdown: true, form: false, year: true, preview: true } : { ...drawn.needs, preview: !!options.preview });

  let icon: string;
  if (seo.favicon) {
    icon = seo.favicon.dataUrl;
    if (!inline) {
      const path = `favicon.${extFor(seo.favicon)}`;
      files.push({ path, dataUrl: icon });
      icon = path;
    }
  } else {
    const svg = letterIcon(config);
    icon = inline ? `data:image/svg+xml,${encodeURIComponent(svg)}` : "favicon.svg";
    if (!inline) files.push({ path: icon, text: svg });
  }

  const title = seo.title.trim() || brand.name.trim() || t("Coming soon");
  const description = seo.description.trim() || config.content.description.trim();
  const siteUrl = isValidEndpoint(seo.siteUrl) ? seo.siteUrl.trim() : "";
  let share = "";
  if (seo.sharePicture && !inline) {
    const path = `${SHARE_FILE}.${extFor(seo.sharePicture)}`;
    files.push({ path, dataUrl: seo.sharePicture.dataUrl });
    // Other sites only take a full address.
    if (siteUrl) share = besidePage(siteUrl, path);
  }

  const meta = (name: string, content: string, kind = "name") => (content ? `<meta ${kind}="${name}" content="${esc(content)}">` : "");
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    meta("description", description),
    seo.noindex ? meta("robots", "noindex, nofollow") : "",
    meta("theme-color", safeColor(seo.themeColor, safeColor(design.accentColor, "#111111"))),
    siteUrl ? `<link rel="canonical" href="${esc(siteUrl)}">` : "",
    meta("og:type", "website", "property"),
    meta("og:title", title, "property"),
    meta("og:description", description, "property"),
    meta("og:url", siteUrl, "property"),
    meta("og:site_name", brand.name.trim(), "property"),
    meta("og:image", share, "property"),
    meta("twitter:card", share ? "summary_large_image" : "summary"),
    `<link rel="icon" href="${esc(icon)}">`,
    editing
      ? `<style id="lp-fonts">${drawn.fontFaces}</style>\n<style id="lp-css">${drawn.css}</style>\n<style>${EDIT_CSS}</style>`
      : inline
        ? `<style>\n${css.replace(/<\/style/gi, "\\3c /style")}</style>`
        : '<link rel="stylesheet" href="assets/css/styles.css">',
    drawn.needs.countdown && !editing ? "<noscript><style>.lp-cd-units{display:none!important}</style></noscript>" : "",
    seo.customHead.trim() ? `<!-- Custom head code -->\n${seo.customHead.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const from = options.preview?.from;
  const before = from ? `<script>window.__LP_SIM__={start:${Math.round(from)},at:Date.now()};</script>\n` : "";
  const script = js ? (inline ? `<script>\n${js}</script>` : '<script src="assets/js/main.js" defer></script>') : "";
  // Links would lead the frame of a preview away from the page.
  const guard = options.preview && !editing ? `<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(!a||a.target==="_blank"||(a.getAttribute("href")||"").charAt(0)==="#")return;e.preventDefault();});</script>\n` : "";

  const html = `<!DOCTYPE html>
<!-- ${esc(t("Made with LaunchPage"))} -->
<html lang="${esc(drawn.lang)}" dir="${drawn.dir}">
<head>
${head}
</head>
<body class="lp-body">
${drawn.html}
${before}${guard}${script}${editing ? `<script>${editJs(editing)}</script>` : ""}
</body>
</html>
`;
  return { html, css, js, files };
}
