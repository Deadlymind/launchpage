// The typefaces a page can use. The files of the web fonts come with this site
// (see page-fonts.ts), and an exported page carries the ones it uses.

export interface FontOption {
  id: string;
  label: string;
  /** Family name; undefined for the fonts every device has. */
  family?: string;
  weights: readonly number[];
  stack: string;
  category: "sans" | "serif" | "display" | "mono";
  /** Average width of a letter in em, to guess the width of a line before the font is there. */
  width: number;
  /**
   * For typefaces whose own digits hang below the line, where a 1 looks like an I: pages print the upright ones, and
   * this is how much wider, in em, one of them can be. A canvas measures only the others.
   */
  digits?: number;
}

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";
const mono = "ui-monospace, monospace";
const web = (id: string, family: string, category: FontOption["category"], width: number, weights: readonly number[], fallback = category === "serif" ? serif : category === "mono" ? mono : sans): FontOption => ({
  id,
  label: family,
  family,
  weights,
  stack: `"${family}", ${fallback}`,
  category,
  width,
});
const to700 = [400, 500, 600, 700] as const;
const to800 = [400, 500, 600, 700, 800] as const;
const system = [400, 700] as const;

export const FONTS: readonly FontOption[] = [
  { id: "system-sans", label: "System Sans", category: "sans", width: 0.47, weights: system, stack: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  { id: "system-serif", label: "System Serif", category: "serif", width: 0.46, weights: system, stack: 'Georgia, Cambria, "Times New Roman", Times, serif' },
  { id: "system-mono", label: "System Mono", category: "mono", width: 0.6, weights: system, stack: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace' },
  web("inter", "Inter", "sans", 0.478, to800),
  web("dm-sans", "DM Sans", "sans", 0.47, to700),
  web("manrope", "Manrope", "sans", 0.46, to800),
  web("plus-jakarta", "Plus Jakarta Sans", "sans", 0.468, to800),
  web("poppins", "Poppins", "sans", 0.5, to800),
  web("montserrat", "Montserrat", "sans", 0.503, to800),
  web("space-grotesk", "Space Grotesk", "sans", 0.489, to700),
  web("sora", "Sora", "sans", 0.507, to800),
  web("outfit", "Outfit", "sans", 0.445, to800),
  web("ibm-plex-sans", "IBM Plex Sans", "sans", 0.47, to700),
  web("rubik", "Rubik", "sans", 0.468, to800),
  { ...web("raleway", "Raleway", "sans", 0.463, to800), digits: 0.1 },
  web("archivo", "Archivo", "sans", 0.44, to800),
  { ...web("syne", "Syne", "display", 0.46, to800), digits: 0.1 },
  web("unbounded", "Unbounded", "display", 0.6, to800),
  web("bebas-neue", "Bebas Neue", "display", 0.342, [400], "Impact, sans-serif"),
  { ...web("playfair", "Playfair Display", "serif", 0.452, to800), digits: 0.07 },
  { ...web("cormorant", "Cormorant Garamond", "serif", 0.394, to700), digits: 0.06 },
  web("fraunces", "Fraunces", "serif", 0.469, to800),
  web("lora", "Lora", "serif", 0.468, to700),
  web("libre-baskerville", "Libre Baskerville", "serif", 0.517, [400, 700]),
  web("instrument-serif", "Instrument Serif", "serif", 0.341, [400]),
  web("jetbrains-mono", "JetBrains Mono", "mono", 0.6, to800),
  web("space-mono", "Space Mono", "mono", 0.612, [400, 700]),
];

export const CUSTOM_FONT_PREFIX = "custom:";

export const getFont = (id: string): FontOption => FONTS.find((font) => font.id === id) ?? FONTS[0];

/** A poster typeface with a single weight is bold as it is. The letters it lacks come from a font of the device and have to be as strong. */
export const onlyBold = (id: string): boolean => getFont(id).category === "display" && getFont(id).weights.length === 1;
/** The weight a page asks for in its headings. */
export const headingWeight = (design: { headingFont: string; headingWeight: number }): number => (onlyBold(design.headingFont) ? 700 : design.headingWeight || 700);

/** The weight of a family that a browser would take for `wanted`. */
export const nearestWeight = (weights: readonly number[], wanted: number): number => [...weights].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0] ?? 400;
