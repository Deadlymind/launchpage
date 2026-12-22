// Colour arithmetic: parsing, mixing and the contrast that the WCAG measures.

export type Rgb = readonly [red: number, green: number, blue: number];

export function safeColor(value: string, fallback: string): string {
  return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value || "") ? value : fallback;
}

export function hexToRgb(hex: string): Rgb {
  let digits = safeColor(hex, "#000000").slice(1);
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join("");
  const value = Number.parseInt(digits.slice(0, 6), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export const rgbToHex = (colour: Rgb): string => `#${colour.map((part) => Math.round(Math.min(255, Math.max(0, part))).toString(16).padStart(2, "0")).join("")}`;

export function rgba(hex: string, alpha: number): string {
  const [red, green, blue] = hexToRgb(hex);
  const see = Math.max(0, Math.min(1, alpha));
  return see === 1 ? rgbToHex([red, green, blue]) : `rgba(${red}, ${green}, ${blue}, ${see.toFixed(3).replace(/\.?0+$/, "") || "0"})`;
}

/** `over` painted on `under`, as a browser does it. */
export const blend = (over: Rgb, under: Rgb, alpha: number): Rgb => [0, 1, 2].map((at) => over[at as 0] * alpha + under[at as 0] * (1 - alpha)) as unknown as Rgb;

export function luminance(colour: Rgb): number {
  const [red, green, blue] = colour.map((part) => {
    const value = part / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Between 1 (the same) and 21 (black on white). */
export function contrast(one: Rgb, other: Rgb): number {
  const [bright, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (bright + 0.05) / (dark + 0.05);
}

/** The worst contrast of a colour on several grounds. */
export const worst = (ink: Rgb, grounds: readonly Rgb[]): number => Math.min(...grounds.map((ground) => contrast(ink, ground)));

/**
 * The nearest colour that reaches `wanted` on every ground: the same hue, moved step by step
 * towards black or white. Null when neither end reaches it, as on a photo with both.
 */
export function readable(hex: string, grounds: readonly Rgb[], wanted: number): string | null {
  const start = hexToRgb(hex);
  if (worst(start, grounds) >= wanted) return rgbToHex(start);
  const ways = [[0, 0, 0] as const, [255, 255, 255] as const].flatMap((end) => {
    for (let step = 1; step <= 50; step += 1) {
      const next = hexToRgb(rgbToHex(blend(end, start, step / 50)));
      if (worst(next, grounds) >= wanted) return [{ step, hex: rgbToHex(next) }];
    }
    return [];
  });
  return ways.sort((a, b) => a.step - b.step)[0]?.hex ?? null;
}

/** OKLCH to sRGB, brought into the range a screen can show by giving up some of the colour. */
export function oklch(light: number, chroma: number, hue: number): Rgb {
  const convert = (amount: number): Rgb => {
    const angle = (hue * Math.PI) / 180;
    const a = amount * Math.cos(angle);
    const b = amount * Math.sin(angle);
    const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const line = (value: number) => 255 * (value <= 0.0031308 ? 12.92 * value : 1.055 * Math.max(value, 0) ** (1 / 2.4) - 0.055);
    return [line(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), line(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), line(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
  };
  const inside = (colour: Rgb) => colour.every((part) => part >= -0.5 && part <= 255.5);
  let amount = chroma;
  let colour = convert(amount);
  while (!inside(colour) && amount > 0.002) {
    amount *= 0.94;
    colour = convert(amount);
  }
  return hexToRgb(rgbToHex(colour));
}
