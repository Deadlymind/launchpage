// Which colours of a page meet, and whether the text on them can be read.
import { locale } from "@/i18n";
import { blend, hexToRgb, type Rgb, readable, rgbToHex, safeColor, worst } from "./colour";
import { groundOf, thirdColour } from "./render/backdrops";
import type { Asset, Design, PageConfig } from "./types";

const rgb = (hex: string) => hexToRgb(safeColor(hex, "#000000"));

/** What lies behind the first screen: every colour that text can end up on. `photo` are the darkest and brightest parts of a picture. */
export function groundsOf(design: Design, photo: readonly Rgb[] = []): Rgb[] {
  const { background: ground } = design;
  let base: Rgb[] = [rgb(ground.color)];
  if (ground.kind === "gradient") {
    const stops = [ground.gradientFrom, ...(ground.useVia ? [ground.gradientVia] : []), ground.gradientTo].map(rgb);
    base = stops.flatMap((stop, at) => (at ? [blend(stops[at - 1], stop, 0.5), stop] : [stop]));
  } else if (ground.kind === "image" && ground.image) {
    base = (photo.length ? photo : [rgb(ground.color)]).map((part) => blend(rgb(ground.overlayColor), part, ground.overlayOpacity / 100));
  }
  const see = Math.max(0, Math.min(100, design.animOpacity)) / 100;
  const one = rgb(safeColor(design.animColor1, design.accentColor));
  const other = rgb(safeColor(design.animColor2, design.accentColor));
  const over = (colours: Rgb[], by = see) => (by > 0.02 ? base.flatMap((under) => colours.map((colour) => blend(colour, under, by))) : []);
  switch (design.animation) {
    // Too small to stand behind a letter.
    case "none":
    case "stars":
      return base;
    case "grid":
      return [...base, ...over([other], see * 0.5)];
    case "shapes":
      return [...base, ...over([one, other, rgb(thirdColour(design))])];
    case "gradient":
    case "rays":
    case "stripes":
      return see >= 1 ? [one, other] : [...over([one, other])];
    default:
      return [...base, ...over([one, other])];
  }
}

const bySide = (design: Design): number => {
  const see = Math.max(0, Math.min(100, design.surfaceOpacity)) / 100;
  return design.surfaceStyle === "none" ? 0 : design.surfaceStyle === "solid" ? Math.max(see, 0.6) : see;
};

/** The panel of the layouts that have one, on top of those grounds. */
const panelsOf = (design: Design, grounds: readonly Rgb[]): Rgb[] => grounds.map((ground) => blend(rgb(design.surfaceColor), ground, bySide(design)));

export type Ink = "textColor" | "mutedColor" | "accentTextColor" | "accentColor";

export interface Pair {
  ink: Ink;
  /** The contrast it has at the worst place, and the one it needs there. */
  ratio: number;
  wanted: number;
  grounds: readonly Rgb[];
}

/** A contrast as people read it: with one decimal, and never rounded up to a rule that it misses. */
export function ratioText(ratio: number, wanted: number): string {
  const shown = ratio < wanted ? Math.floor(ratio * 10) / 10 : Math.round(ratio * 10) / 10;
  return new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(shown);
}

/** Every pair of colours in which this page prints text. */
export function pairsOf(config: PageConfig, photo?: readonly Rgb[]): Pair[] {
  const { design, content, countdown, form, blocks } = config;
  const behind = groundsOf(design, photo);
  // Glass and solid surfaces lie under the field of the form as well.
  const field = form.enabled && (design.surfaceStyle === "glass" || design.surfaceStyle === "solid");
  const panels = field || design.layout === "card" || design.layout === "split" || (design.countdownStyle === "boxes" && countdown.enabled) ? panelsOf(design, behind) : [];
  const shown = blocks.filter((block) => !block.hidden);
  const flat = rgb(groundOf(design));
  const below = shown.flatMap((block) => (block.tone === "page" ? [flat] : block.tone === "tint" ? [blend(rgb(design.textColor), flat, 0.07)] : []));
  const text = [...(design.layout === "card" ? panels : [...behind, ...panels]), ...below];
  const pairs: Pair[] = [];
  const add = (ink: Ink, grounds: readonly Rgb[], wanted: number) => pairs.push({ ink, grounds, wanted, ratio: worst(rgb(design[ink]), grounds) });
  add("textColor", text, 4.5);
  add("mutedColor", text, 4.5);
  add("accentTextColor", [rgb(design.accentColor)], 4.5);
  // Large numbers only: 3 is enough.
  if (content.showPrice || (countdown.enabled && (design.countdownStyle === "outline" || design.countdownStyle === "band"))) add("accentColor", design.layout === "card" ? panels : behind, 3);
  return pairs;
}

/** The colours that make every pair readable, each as close to the chosen one as it gets. Null when the ground itself has to change. */
export function legible(config: PageConfig, photo?: readonly Rgb[]): Partial<Pick<Design, Ink>> | null {
  const changes: Partial<Pick<Design, Ink>> = {};
  for (const pair of pairsOf(config, photo)) {
    if (pair.ratio >= pair.wanted) continue;
    const next = readable(config.design[pair.ink], pair.grounds, pair.wanted);
    if (!next) return null;
    changes[pair.ink] = next;
  }
  // Another accent colour may need another colour on it.
  if (changes.accentColor) {
    const on = readable(config.design.accentTextColor, [rgb(changes.accentColor)], 4.5);
    if (on) changes.accentTextColor = on;
  }
  return changes;
}

/** The least cover over a photo with which everything on it can be read. */
export function coverFor(config: PageConfig, photo: readonly Rgb[]): number | null {
  const { background } = config.design;
  for (let overlayOpacity = Math.ceil(background.overlayOpacity / 5) * 5; overlayOpacity <= 100; overlayOpacity += 5) {
    const design: Design = { ...config.design, background: { ...background, overlayOpacity } };
    if (pairsOf({ ...config, design }, photo).every((pair) => pair.ratio >= pair.wanted)) return overlayOpacity;
  }
  return null;
}

/** White on a dark cover: what a photo gets whose light parts the page's own colours cannot stand on. */
const NIGHT = { ground: "#140d0a", text: "#ffffff", muted: "#ece5e0" };

/**
 * The page with a photo behind it, under the thinnest cover on which everything can be read. If the page's own colour
 * would have to hide most of the photo, the cover turns dark and the text white.
 */
export function onPhoto(config: PageConfig, image: Asset, photo: readonly Rgb[]): PageConfig {
  const { design } = config;
  const { background } = design;
  const reads = (page: PageConfig) => pairsOf(page, photo).every((pair) => pair.ratio >= pair.wanted);
  const kept: PageConfig = { ...config, design: { ...design, background: { ...background, kind: "image", image } } };
  // One photo in place of another: what somebody set for it stays, as long as it does its work.
  if (background.kind === "image" && background.image && reads(kept)) return kept;
  const under = (overlayColor: string, ink: Partial<Design>) => {
    const page: PageConfig = { ...kept, design: { ...kept.design, ...ink, background: { ...kept.design.background, overlayColor, overlayOpacity: 20 } } };
    const cover = coverFor(page, photo);
    return cover === null ? null : { cover, page: { ...page, design: { ...page.design, background: { ...page.design.background, overlayOpacity: cover } } } };
  };
  const own = under(groundOf(design), {});
  const night = under(NIGHT.ground, { textColor: NIGHT.text, mutedColor: NIGHT.muted, surfaceColor: design.surfaceStyle === "solid" ? NIGHT.ground : NIGHT.text });
  if (own && (own.cover <= 60 || !night || night.cover >= own.cover)) return own.page;
  return night?.page ?? { ...kept, design: { ...kept.design, ...legible(kept, photo) } };
}

/** The darkest and the brightest tenth of a picture, and its average. */
export function extremes(pixels: Uint8ClampedArray): Rgb[] {
  const all: Rgb[] = [];
  for (let at = 0; at < pixels.length; at += 4) all.push([pixels[at], pixels[at + 1], pixels[at + 2]]);
  const weight = ([red, green, blue]: Rgb) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  all.sort((a, b) => weight(a) - weight(b));
  const tenth = Math.max(1, Math.round(all.length / 10));
  const mean = (some: readonly Rgb[]): Rgb => [0, 1, 2].map((part) => some.reduce((sum, one) => sum + one[part as 0], 0) / some.length) as unknown as Rgb;
  return [mean(all.slice(0, tenth)), mean(all), mean(all.slice(-tenth))].map((one) => hexToRgb(rgbToHex(one)));
}

const looked = new Map<string, Promise<Rgb[]>>();
/** Looks at a picture in the browser. */
export function photoGrounds(asset: Asset): Promise<Rgb[]> {
  const known = looked.get(asset.id);
  if (known) return known;
  const look = (async () => {
    const image = new Image();
    image.src = asset.dataUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return [];
    context.drawImage(image, 0, 0, 32, 32);
    return extremes(context.getImageData(0, 0, 32, 32).data);
  })().catch((): Rgb[] => []);
  looked.set(asset.id, look);
  return look;
}

/** The change that puts a picture behind a page, so that the text on it can be read. */
export async function behindPage(image: Asset): Promise<(config: PageConfig) => PageConfig> {
  const photo = await photoGrounds(image);
  return (config) => onPhoto(config, image, photo);
}
