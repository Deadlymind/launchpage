// The picture that chats and social networks show with a link: the page itself,
// set as a card of 1200 × 630 and photographed in the browser.
import { picture } from "@/kit";
import { safeColor } from "./colour";
import { type FontFile, fontFiles, outside, reachOf } from "./font-files";
import { CUSTOM_FONT_PREFIX, getFont, headingWeight } from "./fonts";
import { uid } from "./ids";
import { fontNeeds, type Measure } from "./render";
import { fontStack, leading } from "./render/css";
import { bound, breaks, fit, wider } from "./render/fit";
import { headlineOf } from "./render/parts";
import { CARD, cardConfig, renderStill } from "./render/still";
import type { Asset, PageConfig } from "./types";

/** Letters that the typeface lacks come from the device of whoever looks at the page. There they can be wider than here by about this much. */
const SPARE = 0.15;

/** Measures with the fonts of this device. They have to be loaded. */
export function measureWith(config: PageConfig): Measure {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return (text) => Array.from(text).length * 0.55;
  const { headingFont } = config.design;
  context.font = `${headingWeight(config.design)} 100px ${fontStack(headingFont, config)}`;
  const [font, reach] = [getFont(headingFont), reachOf(headingFont)];
  return (text) => (context.measureText(text).width / 100 + wider(font, text)) * (1 + SPARE * outside(reach, text));
}

/** Waits until the fonts of a page can be drawn. One that does not arrive is replaced by its fallback. */
export async function fontsReady(config: PageConfig, text = "Aa0"): Promise<void> {
  const { headingFont, bodyFont } = config.design;
  const wait = (weight: number, id: string) => document.fonts.load(`${weight} 20px ${fontStack(id, config)}`, text).catch(() => []);
  await Promise.all([wait(headingWeight(config.design), headingFont), wait(400, bodyFont), wait(600, bodyFont)]);
}

/** An uploaded font has to be made known to this document before anything can be measured with it. */
export async function installCustomFonts(config: PageConfig): Promise<void> {
  const { customFonts, headingFont, bodyFont } = config.design;
  await Promise.all(
    customFonts
      .filter((font) => [headingFont, bodyFont].includes(CUSTOM_FONT_PREFIX + font.id))
      .map(async (font) => {
        if ([...document.fonts].some((face) => face.family.replace(/["']/g, "") === font.family && face.status === "loaded")) return;
        const face = new FontFace(font.family, `url("${font.dataUrl}")`, { weight: "100 900" });
        document.fonts.add(await face.load());
      }),
  ).catch(() => undefined);
}

const face = (font: Pick<FontFile, "family" | "dataUrl" | "weight" | "range">) => `@font-face{font-family:"${font.family}";src:url("${font.dataUrl}");font-weight:${font.weight}${font.range ? `;unicode-range:${font.range}` : ""}}`;

/** The card as one SVG that carries everything it shows. */
export async function cardSvg(config: PageConfig): Promise<string> {
  const card = cardConfig(config);
  await installCustomFonts(card);
  await fontsReady(card, card.content.headline);
  const fonts = await fontFiles(fontNeeds(card), JSON.stringify(card.content) + card.brand.name).catch(() => []);
  const own = card.design.customFonts.filter((font) => [card.design.headingFont, card.design.bodyFont].includes(CUSTOM_FONT_PREFIX + font.id)).map((font) => face({ ...font, weight: "100 900", range: "" }));
  const still = renderStill(card, { ...CARD, measure: measureWith(card) }).replaceAll(":host", ".lp-card");
  // Parsed as a page and written as XML, which is stricter about tags that stay open.
  const holder = document.implementation.createHTMLDocument("");
  holder.body.innerHTML = `<div class="lp-card" style="width:${CARD.width}px;height:${CARD.height}px"><style>${[...own, ...fonts.map(face)].join("")}</style>${still}</div>`;
  const markup = new XMLSerializer().serializeToString(holder.body.firstElementChild as Element);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
}

/** Without help from the renderer: the ground, the headline and the name. For browsers that refuse to photograph a page. */
function plainCard(config: PageConfig, context: CanvasRenderingContext2D): void {
  const card = cardConfig(config);
  const { design, content, brand } = card;
  const text = design.headingUppercase ? headlineOf(card).toUpperCase() : headlineOf(card);
  context.fillStyle = safeColor(design.background.kind === "gradient" ? design.background.gradientFrom : design.background.color, "#ffffff");
  context.fillRect(0, 0, CARD.width, CARD.height);
  context.fillStyle = safeColor(design.textColor, "#111111");
  context.textBaseline = "top";
  const fitted = fit(text, measureWith(card), leading(card)).wide;
  const size = Math.min(1080 / fitted.width, 380 / fitted.lines / 0.95);
  context.font = `${design.headingWeight} ${size}px ${fontStack(design.headingFont, card)}`;
  let y = 60;
  let line = "";
  const write = (words: string) => {
    context.fillText(words, 60, y);
    y += size * Math.max(0.98, leading(card));
  };
  for (const word of bound(text).split(breaks)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > 1085) {
      write(line);
      line = word;
    } else line = next;
  }
  write(line);
  context.font = `600 34px ${fontStack(design.bodyFont, card)}`;
  context.fillText([content.description, brand.name].filter(Boolean).join("   "), 60, CARD.height - 90, 1080);
}

/** Draws the card. JPEG, because every network takes it and it stays small. */
export async function drawCard(config: PageConfig): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw pictures.");
  try {
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await cardSvg(config))}`;
    await image.decode();
    // Some browsers paint the letters only when the picture is drawn a second time.
    context.drawImage(image, 0, 0);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    context.drawImage(image, 0, 0);
    return await picture(canvas, "image/jpeg", 0.9);
  } catch {
    const fresh = document.createElement("canvas");
    fresh.width = CARD.width;
    fresh.height = CARD.height;
    const plain = fresh.getContext("2d");
    if (!plain) throw new Error("This browser cannot draw pictures.");
    plainCard(config, plain);
    return picture(fresh, "image/jpeg", 0.9);
  }
}

/** The card belongs to the page: it is drawn anew with every download. A picture that somebody chose is left alone. */
export const isDrawn = (asset: Asset | null): boolean => asset?.id.startsWith("card_") ?? false;

/** The card as a file of the page. */
export async function shareAsset(config: PageConfig): Promise<Asset> {
  const blob = await drawCard(config);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("The picture could not be read."));
    reader.readAsDataURL(blob);
  });
  return { id: uid("card"), name: "share.jpg", mime: "image/jpeg", dataUrl };
}
