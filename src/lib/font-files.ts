// Finds the font files a page needs among the ones this site serves, so that an
// exported page can carry them along: only the families it uses, only the
// weights it prints, and only the alphabets that occur in its text.
import { CUSTOM_FONT_PREFIX, getFont, nearestWeight } from "./fonts";

/** One @font-face rule of this site. */
export interface Face {
  family: string;
  /** "700", or "100 900" for a variable font. */
  weight: string;
  style: string;
  /** The characters the file is for, as CSS writes them. Empty means all. */
  range: string;
  url: string;
}

export interface FontFile {
  family: string;
  weight: string;
  range: string;
  mime: string;
  dataUrl: string;
}

export interface FontNeed {
  family: string;
  weights: readonly number[];
}

const unquoted = (name: string) => name.trim().replace(/^["']|["']$/g, "");

/** The rules for these families in the stylesheets of the document. */
export function facesIn(sheets: Iterable<CSSStyleSheet>, families: readonly string[]): Face[] {
  const found: Face[] = [];
  for (const sheet of sheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // Of another site, for example from a browser extension.
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const value = (name: string) => rule.style.getPropertyValue(name).trim();
      const family = unquoted(value("font-family"));
      const address = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(value("src"))?.[1];
      if (!address || !families.includes(family)) continue;
      found.push({ family, weight: value("font-weight") || "400", style: value("font-style") || "normal", range: value("unicode-range"), url: new URL(address, sheet.href ?? document.baseURI).href });
    }
  }
  return found;
}

export function parseRange(range: string): [from: number, to: number][] {
  return range.split(",").flatMap((one): [number, number][] => {
    const hit = /^\s*U\+([0-9a-f?]+)(?:-([0-9a-f]+))?\s*$/i.exec(one);
    if (!hit) return [];
    const from = Number.parseInt(hit[1].replaceAll("?", "0"), 16);
    return [[from, hit[2] ? Number.parseInt(hit[2], 16) : Number.parseInt(hit[1].replaceAll("?", "f"), 16)]];
  });
}

type Range = readonly [from: number, to: number];
const EVERYTHING: readonly Range[] = [[0, 0x10ffff]];
const reaches = new Map<string, readonly Range[]>();
/** The characters that a typeface has. None for the fonts of the device, which differ from one to the next, and all for an uploaded one, of which nothing is known. */
export function reachOf(id: string): readonly Range[] {
  if (id.startsWith(CUSTOM_FONT_PREFIX)) return EVERYTHING;
  const { family } = getFont(id);
  if (!family) return [];
  const known = reaches.get(family);
  if (known) return known;
  const faces = facesIn(document.styleSheets, [family]);
  if (!faces.length) return EVERYTHING; // The stylesheet is still on its way.
  const reach = faces.flatMap((face) => (face.range ? parseRange(face.range) : EVERYTHING));
  reaches.set(family, reach);
  return reach;
}

/** The part of a text, from 0 to 1, whose letters lie outside. Chinese and Japanese signs are as wide as high in every typeface and do not count. */
export function outside(reach: readonly Range[], text: string): number {
  const letters = text.match(/[\p{L}\p{N}]/gu) ?? [];
  const strange = letters.filter((letter) => {
    const code = letter.codePointAt(0) ?? 0;
    return !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(letter) && !reach.some(([from, to]) => code >= from && code <= to);
  });
  return letters.length ? strange.length / letters.length : 0;
}

function covers(face: Face, codes: ReadonlySet<number>): boolean {
  const ranges = parseRange(face.range);
  if (!ranges.length) return true;
  for (const code of codes) if (ranges.some(([from, to]) => code >= from && code <= to)) return true;
  return false;
}

/** The faces that `text` needs, in the order of the stylesheet. */
export function chooseFaces(faces: readonly Face[], needs: readonly FontNeed[], text: string): Face[] {
  // A form or a countdown prints letters later that are not in the text yet: plain Latin always comes along.
  const codes = new Set([..."Aa0", ...text].map((letter) => letter.codePointAt(0) ?? 0));
  return needs.flatMap(({ family, weights }) => {
    const mine = faces.filter((face) => face.family === family && face.style === "normal" && covers(face, codes));
    const steady = [...new Set(mine.filter((face) => !face.weight.includes(" ")).map((face) => Number(face.weight) || 400))];
    const wanted = new Set(weights.map((weight) => nearestWeight(steady, weight)));
    return mine.filter((face) => face.weight.includes(" ") || wanted.has(Number(face.weight) || 400));
  });
}

function base64(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(text);
}

const loaded = new Map<string, Promise<string>>();
function fileOf(url: string): Promise<string> {
  let file = loaded.get(url);
  if (!file) {
    file = fetch(url).then(async (answer) => {
      if (!answer.ok) throw new Error(`The font file ${url} could not be loaded.`);
      return `data:font/woff2;base64,${base64(new Uint8Array(await answer.arrayBuffer()))}`;
    });
    // A connection that was gone for a moment must not leave the page without its type for the rest of the visit.
    file.catch(() => loaded.delete(url));
    loaded.set(url, file);
  }
  return file;
}

/** The font files for a page with this text. Asks only this site for them. */
export async function fontFiles(needs: readonly FontNeed[], text: string): Promise<FontFile[]> {
  if (!needs.length) return [];
  const faces = chooseFaces(
    facesIn(
      document.styleSheets,
      needs.map((need) => need.family),
    ),
    needs,
    text,
  );
  return Promise.all(faces.map(async (face) => ({ family: face.family, weight: face.weight, range: face.range, mime: "font/woff2", dataUrl: await fileOf(face.url) })));
}
