// Another look for the same page at the press of a button. The choices are made
// by a random number, the colours are computed, and what cannot be read is not shown.
import { blend, contrast, hexToRgb, oklch, readable, type Rgb, rgbToHex, worst } from "./colour";
import { groundsOf, legible, pairsOf } from "./legibility";
import { seeded } from "./render/backdrops";
import type { AnimationKind, CountdownStyle, Design, LayoutKind, PageConfig } from "./types";

/** What stays as it is. */
export interface Locks {
  colours: boolean;
  type: boolean;
  layout: boolean;
}
export const NO_LOCKS: Locks = { colours: false, type: false, layout: false };

const black: Rgb = [0, 0, 0];
const white: Rgb = [255, 255, 255];
const nearBlack = (hue: number) => oklch(0.2, 0.04, hue);

type Colours = Pick<Design, "textColor" | "mutedColor" | "accentColor" | "accentTextColor" | "surfaceColor" | "animColor1" | "animColor2"> & { ground: string };

/** Hues that stay clean as a large bright field. */
const vivid = [28, 45, 70, 95, 128, 160, 195, 235, 262, 295, 335, 355];

function colours(random: () => number, kind: "vivid" | "pale" | "white" | "dark"): Colours {
  const hue = vivid[Math.floor(random() * vivid.length)];
  const away = (hue + [150, 180, 210, 40, 320][Math.floor(random() * 5)]) % 360;
  if (kind === "vivid") {
    // Yellow is brightest where blue is still dark.
    const light = hue > 60 && hue < 140 ? 0.86 : hue >= 235 && hue < 300 ? 0.5 : 0.7;
    const ground = oklch(light, 0.21, hue);
    const dark = contrast(black, ground) >= contrast(white, ground);
    const ink = dark ? nearBlack(hue) : white;
    return {
      ground: rgbToHex(ground),
      textColor: rgbToHex(ink),
      mutedColor: rgbToHex(blend(ink, ground, 0.86)),
      accentColor: rgbToHex(ink),
      accentTextColor: rgbToHex(oklch(dark ? 0.92 : 0.45, dark ? 0.07 : 0.2, hue)),
      surfaceColor: rgbToHex(ink),
      animColor1: rgbToHex(ground),
      animColor2: rgbToHex(oklch(light + (dark ? 0.05 : -0.05), 0.19, hue)),
    };
  }
  if (kind === "dark") {
    const ground = oklch(0.2 + random() * 0.1, 0.05, hue);
    const accent = oklch(0.86, 0.19, away);
    return {
      ground: rgbToHex(ground),
      textColor: rgbToHex(oklch(0.96, 0.02, hue)),
      mutedColor: rgbToHex(oklch(0.8, 0.03, hue)),
      accentColor: rgbToHex(accent),
      accentTextColor: rgbToHex(nearBlack(away)),
      surfaceColor: "#ffffff",
      animColor1: rgbToHex(oklch(0.29, 0.06, hue)),
      animColor2: rgbToHex(oklch(0.35, 0.09, away)),
    };
  }
  const ground = kind === "white" ? white : oklch(0.92, 0.055, hue);
  const accent = oklch(kind === "white" ? 0.55 : 0.42, 0.22, kind === "white" ? hue : away);
  return {
    ground: rgbToHex(ground),
    textColor: rgbToHex(oklch(0.21, 0.05, hue)),
    mutedColor: rgbToHex(oklch(0.42, 0.04, hue)),
    accentColor: rgbToHex(accent),
    accentTextColor: "#ffffff",
    surfaceColor: "#ffffff",
    animColor1: rgbToHex(oklch(0.86, 0.1, hue)),
    animColor2: rgbToHex(oklch(0.88, 0.11, away)),
  };
}

interface TypeChoice {
  headingFont: string;
  bodyFont: string;
  headingWeight: number;
  headingUppercase?: boolean;
}
const pairsOfType: readonly TypeChoice[] = [
  { headingFont: "inter", bodyFont: "inter", headingWeight: 800 },
  { headingFont: "space-grotesk", bodyFont: "space-grotesk", headingWeight: 700 },
  { headingFont: "bebas-neue", bodyFont: "archivo", headingWeight: 400, headingUppercase: true },
  { headingFont: "archivo", bodyFont: "archivo", headingWeight: 800, headingUppercase: true },
  { headingFont: "unbounded", bodyFont: "outfit", headingWeight: 800 },
  { headingFont: "outfit", bodyFont: "outfit", headingWeight: 700 },
  { headingFont: "plus-jakarta", bodyFont: "plus-jakarta", headingWeight: 800 },
  { headingFont: "syne", bodyFont: "dm-sans", headingWeight: 800 },
  { headingFont: "sora", bodyFont: "sora", headingWeight: 800 },
  { headingFont: "fraunces", bodyFont: "dm-sans", headingWeight: 700 },
  { headingFont: "cormorant", bodyFont: "cormorant", headingWeight: 600 },
  { headingFont: "instrument-serif", bodyFont: "inter", headingWeight: 400 },
  { headingFont: "playfair", bodyFont: "lora", headingWeight: 800 },
  { headingFont: "jetbrains-mono", bodyFont: "jetbrains-mono", headingWeight: 800 },
  { headingFont: "ibm-plex-sans", bodyFont: "ibm-plex-sans", headingWeight: 700 },
];

const layouts: readonly LayoutKind[] = ["poster", "poster", "left", "left", "centered", "halves", "split", "card"];
const counting: Record<LayoutKind, readonly CountdownStyle[]> = {
  poster: ["band", "line", "boxes", "flip"],
  left: ["band", "line", "flip", "boxes"],
  centered: ["flip", "minimal", "line", "boxes", "band"],
  halves: ["boxes", "band", "line"],
  split: ["boxes", "outline", "minimal"],
  card: ["minimal", "boxes", "flip"],
};
const backdrops: readonly AnimationKind[] = ["none", "none", "none", "dots", "stripes", "rays", "shapes", "sun", "waves"];

const pick = <T>(random: () => number, from: readonly T[]): T => from[Math.floor(random() * from.length)];

function attempt(config: PageConfig, random: () => number, locks: Locks): PageConfig {
  const { design } = config;
  let next: Design = design;
  if (!locks.type) {
    const type = pick(random, pairsOfType);
    next = { ...next, headingUppercase: false, ...type };
  }
  if (!locks.layout) {
    const layout = pick(random, layouts);
    const round = pick(random, [0, 0, 4, 12, 30]);
    next = {
      ...next,
      layout,
      radius: round,
      headlineScale: layout === "poster" ? "fit" : layout === "halves" || layout === "split" || layout === "card" ? "lg" : pick(random, ["xl", "lg", "fit"] as const),
      countdownStyle: pick(random, counting[layout]),
      labelStyle: pick(random, ["plain", "plain", "tag"] as const),
      frame: layout === "halves" ? "none" : pick(random, ["none", "none", "none", "line", "double", "hazard"] as const),
      surfaceStyle: layout === "card" || layout === "split" ? pick(random, ["solid", "outline"] as const) : "none",
      surfaceOpacity: 100,
    };
  }
  if (!locks.colours) {
    const kind = pick(random, ["vivid", "vivid", "vivid", "pale", "pale", "white", "dark", "dark"] as const);
    const { ground, ...rest } = colours(random, kind);
    const animation = pick(random, backdrops);
    next = {
      ...next,
      ...rest,
      background: { ...next.background, kind: next.background.kind === "image" && next.background.image ? "image" : "solid", color: ground },
      animation: kind === "white" && animation !== "none" ? "shapes" : animation,
      animOpacity: 100,
      animSpeed: 1,
    };
  }
  // A panel is paper on the wall: it has the colour of the ground, seen through nothing.
  if (!locks.layout || !locks.colours) next = { ...next, surfaceColor: next.surfaceStyle === "solid" || next.surfaceStyle === "outline" ? next.background.color : next.textColor };
  return { ...config, design: next, seo: { ...config.seo, themeColor: next.background.color } };
}

/** Another look, always the same one for the same number. Whatever is locked stays, and all text can be read. */
export function shuffle(config: PageConfig, seed: number, locks: Locks = NO_LOCKS, photo?: readonly Rgb[]): PageConfig {
  const random = seeded(seed);
  for (let round = 0; round < 40; round += 1) {
    const next = attempt(config, random, locks);
    const weak = pairsOf(next, photo).filter((pair) => pair.ratio < pair.wanted);
    if (!weak.length) return next;
    if (locks.colours) continue;
    const better = legible(next, photo);
    if (!better) continue;
    const mended = { ...next, design: { ...next.design, ...better } };
    if (pairsOf(mended, photo).every((pair) => pair.ratio >= pair.wanted)) return mended;
  }
  // Locked colours that cannot be read anywhere, or a photo with everything in it: black or white decides.
  const grounds = groundsOf(config.design, photo);
  const ink = worst(black, grounds) >= worst(white, grounds) ? "#000000" : "#ffffff";
  return locks.colours ? attempt(config, random, locks) : { ...config, design: { ...config.design, textColor: readable(ink, grounds, 4.5) ?? ink, mutedColor: readable(ink, grounds, 4.5) ?? ink } };
}

/** The eight sets of colours that earlier versions of the app offered, and what they are called. */
export const PALETTES: readonly { name: string; ground: string; text: string; muted: string; accent: string; onAccent: string }[] = [
  { name: "Paper", ground: "#ffffff", text: "#111111", muted: "#4d4d54", accent: "#111111", onAccent: "#ffffff" },
  { name: "Midnight", ground: "#0b1020", text: "#f1f5ff", muted: "#a9b4cf", accent: "#7c9cff", onAccent: "#0b1020" },
  { name: "Ocean", ground: "#05343f", text: "#e9fbff", muted: "#a7cfd8", accent: "#3fe0d0", onAccent: "#042a33" },
  { name: "Forest", ground: "#12301f", text: "#effaf0", muted: "#b2cdb8", accent: "#a5e65a", onAccent: "#12301f" },
  { name: "Sunset", ground: "#ffb199", text: "#3a0d12", muted: "#5e2328", accent: "#3a0d12", onAccent: "#ffe3d8" },
  { name: "Rose", ground: "#ffe1e8", text: "#4a0c22", muted: "#7a3049", accent: "#c0134e", onAccent: "#ffffff" },
  { name: "Gold", ground: "#17130a", text: "#fbf3df", muted: "#cdbf9c", accent: "#f0c14b", onAccent: "#17130a" },
  { name: "Grape", ground: "#2b1055", text: "#f6efff", muted: "#cbb8ea", accent: "#ff8ad8", onAccent: "#2b1055" },
];

/** A set of colours on the page as it is: the backdrop takes shades of the new ground. */
export function applyPalette(config: PageConfig, palette: (typeof PALETTES)[number]): PageConfig {
  const { design } = config;
  const ground = hexToRgb(palette.ground);
  const accent = hexToRgb(palette.accent);
  return {
    ...config,
    design: {
      ...design,
      textColor: palette.text,
      mutedColor: palette.muted,
      accentColor: palette.accent,
      accentTextColor: palette.onAccent,
      surfaceColor: design.surfaceStyle === "solid" ? palette.ground : palette.text,
      animColor1: rgbToHex(blend(accent, ground, 0.14)),
      animColor2: rgbToHex(blend(accent, ground, 0.2)),
      background: { ...design.background, kind: design.background.kind === "image" && design.background.image ? "image" : "solid", color: palette.ground, overlayColor: palette.ground },
    },
    seo: { ...config.seo, themeColor: palette.ground },
  };
}
