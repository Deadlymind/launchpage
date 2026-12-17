export interface FontOption {
  id: string;
  label: string;
  /** Google Fonts family name; undefined for system stacks. */
  google?: string;
  weights?: number[];
  stack: string;
  category: "sans" | "serif" | "display" | "mono";
}

export const FONTS: FontOption[] = [
  { id: "system-sans", label: "System Sans", category: "sans", stack: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  { id: "system-serif", label: "System Serif", category: "serif", stack: 'Georgia, Cambria, "Times New Roman", Times, serif' },
  { id: "system-mono", label: "System Mono", category: "mono", stack: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace' },
  { id: "inter", label: "Inter", google: "Inter", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Inter", system-ui, sans-serif' },
  { id: "dm-sans", label: "DM Sans", google: "DM Sans", weights: [400, 500, 600, 700], category: "sans", stack: '"DM Sans", system-ui, sans-serif' },
  { id: "manrope", label: "Manrope", google: "Manrope", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Manrope", system-ui, sans-serif' },
  { id: "plus-jakarta", label: "Plus Jakarta Sans", google: "Plus Jakarta Sans", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { id: "poppins", label: "Poppins", google: "Poppins", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Poppins", system-ui, sans-serif' },
  { id: "montserrat", label: "Montserrat", google: "Montserrat", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Montserrat", system-ui, sans-serif' },
  { id: "space-grotesk", label: "Space Grotesk", google: "Space Grotesk", weights: [400, 500, 600, 700], category: "sans", stack: '"Space Grotesk", system-ui, sans-serif' },
  { id: "sora", label: "Sora", google: "Sora", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Sora", system-ui, sans-serif' },
  { id: "outfit", label: "Outfit", google: "Outfit", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Outfit", system-ui, sans-serif' },
  { id: "ibm-plex-sans", label: "IBM Plex Sans", google: "IBM Plex Sans", weights: [400, 500, 600, 700], category: "sans", stack: '"IBM Plex Sans", system-ui, sans-serif' },
  { id: "rubik", label: "Rubik", google: "Rubik", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Rubik", system-ui, sans-serif' },
  { id: "raleway", label: "Raleway", google: "Raleway", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Raleway", system-ui, sans-serif' },
  { id: "archivo", label: "Archivo", google: "Archivo", weights: [400, 500, 600, 700, 800], category: "sans", stack: '"Archivo", system-ui, sans-serif' },
  { id: "syne", label: "Syne", google: "Syne", weights: [400, 500, 600, 700, 800], category: "display", stack: '"Syne", system-ui, sans-serif' },
  { id: "unbounded", label: "Unbounded", google: "Unbounded", weights: [400, 500, 600, 700, 800], category: "display", stack: '"Unbounded", system-ui, sans-serif' },
  { id: "bebas-neue", label: "Bebas Neue", google: "Bebas Neue", weights: [400], category: "display", stack: '"Bebas Neue", Impact, sans-serif' },
  { id: "playfair", label: "Playfair Display", google: "Playfair Display", weights: [400, 500, 600, 700, 800], category: "serif", stack: '"Playfair Display", Georgia, serif' },
  { id: "cormorant", label: "Cormorant Garamond", google: "Cormorant Garamond", weights: [400, 500, 600, 700], category: "serif", stack: '"Cormorant Garamond", Georgia, serif' },
  { id: "fraunces", label: "Fraunces", google: "Fraunces", weights: [400, 500, 600, 700, 800], category: "serif", stack: '"Fraunces", Georgia, serif' },
  { id: "lora", label: "Lora", google: "Lora", weights: [400, 500, 600, 700], category: "serif", stack: '"Lora", Georgia, serif' },
  { id: "libre-baskerville", label: "Libre Baskerville", google: "Libre Baskerville", weights: [400, 700], category: "serif", stack: '"Libre Baskerville", Georgia, serif' },
  { id: "instrument-serif", label: "Instrument Serif", google: "Instrument Serif", weights: [400], category: "serif", stack: '"Instrument Serif", Georgia, serif' },
  { id: "jetbrains-mono", label: "JetBrains Mono", google: "JetBrains Mono", weights: [400, 500, 600, 700, 800], category: "mono", stack: '"JetBrains Mono", ui-monospace, monospace' },
  { id: "space-mono", label: "Space Mono", google: "Space Mono", weights: [400, 700], category: "mono", stack: '"Space Mono", ui-monospace, monospace' },
];

export const CUSTOM_FONT_PREFIX = "custom:";

export function getFont(id: string): FontOption {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

/** Builds a Google Fonts css2 URL for the given font ids, or null when none are needed. */
export function googleFontsUrl(ids: string[]): string | null {
  const unique = Array.from(new Set(ids))
    .filter((id) => !id.startsWith(CUSTOM_FONT_PREFIX))
    .map(getFont)
    .filter((f) => f.google);
  if (unique.length === 0) return null;
  const families = unique
    .map((f) => `family=${encodeURIComponent(f.google!).replace(/%20/g, "+")}:wght@${f.weights!.join(";")}`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
