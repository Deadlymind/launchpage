// A headline that fills the width of the page, as on a poster: broken into the
// lines that let it be printed largest, for a wide page and for a narrow one.
import type { FontOption } from "../fonts";

/** Width of a text in em. */
export type Measure = (text: string) => number;

const widths: readonly (readonly [letters: string, width: number])[] = [
  ["ijl.,:;'’|!", 0.55],
  ["I ", 0.6],
  ["frt()-", 0.75],
  ["csvxyzkJ?", 0.98],
  ["mM", 1.75],
  ["wW", 1.6],
  ["%@&", 1.75],
];

/** Guesses the width of a text before the font can be asked, as when the site is built. A little too wide rather than too narrow. */
export function guess(font: Pick<FontOption, "width" | "category" | "id" | "digits">, weight: number): Measure {
  const heavy = 1.02 + Math.max(0, weight - 400) / 2600;
  return (text) => {
    let sum = 0;
    for (const letter of text.replace(/[\u00a0\u202f]/g, " ")) {
      const code = letter.codePointAt(0) ?? 0;
      // A sign above or below the letter before it.
      if (/\p{Mn}/u.test(letter)) continue;
      if (code > 0x2e80) sum += 1;
      else if (font.category === "mono") sum += font.width;
      // Bebas Neue has only capitals, all about as wide.
      else if (font.id === "bebas-neue") sum += /[ .,:;'’!I|ijl1]/.test(letter) ? 0.2 : 0.4;
      else {
        const known = widths.find(([letters]) => letters.includes(letter))?.[1];
        const capital = letter !== letter.toLowerCase();
        sum += (known ?? (capital ? 1.42 : 1.16)) * font.width * heavy;
      }
    }
    return sum + wider(font, text);
  };
}

/** What the upright digits of a typeface add to the width of a text. */
export const wider = ({ digits = 0 }: Pick<FontOption, "digits">, text: string): number => digits * (text.match(/\d/g)?.length ?? 0);

/** A word, and what stands before it when both are on one line. Japanese and Chinese words follow each other without a space. */
interface Token {
  text: string;
  glue: string;
}

/** What no line may begin with, as in the French "Bientôt !" and "En construction :". */
const signs = "[:;!?%€»›–—]";

/** Keeps a short number with the word before it: "No. 4" and "Toaster 2" are one thing. So are a word and a sign that stands alone after it. */
export const bound = (text: string): string =>
  text
    .replace(/(\S)[^\S\n]+(?=\p{Nd}{1,3}(?![\p{L}\p{N}]))/gu, "$1\u00a0")
    .replace(new RegExp(`(\\S)[^\\S\\n\\u00a0\\u202f]+(?=${signs}+(?:\\s|$))`, "gu"), "$1\u00a0")
    .replace(/([«‹])[^\S\n\u00a0\u202f]+(?=\S)/gu, "$1\u00a0");

/** White space at which a line may be broken. */
export const breaks = /[^\S\u00a0\u202f]+/;

const withoutSpaces = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;

function tokens(text: string): Token[] {
  const words = bound(text).split(breaks).filter(Boolean);
  return words.flatMap((word): Token[] => {
    if (!withoutSpaces.test(word) || typeof Intl.Segmenter === "undefined") return [{ text: word, glue: " " }];
    const parts: string[] = [];
    for (const { segment } of new Intl.Segmenter("ja", { granularity: "word" }).segment(word)) {
      // A mark such as 。 stays with the word before it.
      if (parts.length && !/[\p{L}\p{N}]/u.test(segment)) parts[parts.length - 1] += segment;
      else parts.push(segment);
    }
    return parts.map((part, at) => ({ text: part, glue: at ? "" : " " }));
  });
}

/** The words that a line can be broken between. */
export const wordsOf = (text: string): string[] => tokens(text).map((word) => word.text);

const joined = (words: readonly Token[]): string => words.map((word, at) => (at ? word.glue : "") + word.text).join("");

interface Lines {
  /** The words each line starts with, by number. */
  starts: number[];
  /** Width of the longest line in em. */
  width: number;
}

/** Splits words into at most `count` lines whose longest is as short as possible. */
function split(words: readonly Token[], count: number, measure: Measure): Lines {
  const width = (from: number, to: number) => measure(joined(words.slice(from, to)));
  // best[at]: the shortest longest line when the words up to `at` stand on the lines so far.
  let best: Lines[] = words.map((_, at) => ({ width: width(0, at + 1), starts: [0] }));
  for (let lines = 2; lines <= count; lines += 1) {
    const before = best;
    best = words.map((_, at) => {
      let found = before[at];
      for (let start = 1; start <= at; start += 1) {
        const longest = Math.max(before[start - 1].width, width(start, at + 1));
        if (longest < found.width - 1e-9) found = { width: longest, starts: [...before[start - 1].starts, start] };
      }
      return found;
    });
  }
  return best[words.length - 1];
}

/** The best lines for a box that is `shape` times as wide as it is high. */
function best(words: readonly Token[], measure: Measure, shape: number, leading: number, most: number): Lines {
  let chosen = split(words, 1, measure);
  let size = 0;
  for (let count = 1; count <= Math.min(most, words.length); count += 1) {
    const lines = split(words, count, measure);
    // Limited by the width of the box, or by its height.
    const possible = Math.min(1 / lines.width, 1 / shape / (lines.starts.length * leading));
    if (possible > size * 1.02) {
      size = possible;
      chosen = lines;
    }
  }
  return chosen;
}

export type Cut = "wide" | "narrow" | "both";

export interface Fitted {
  words: { text: string; glue: string; /** A new line begins here, on which kind of page. */ cut?: Cut }[];
  /** Width of the longest line in em, and the height of all, counted in lines of Latin letters. */
  wide: { width: number; lines: number };
  narrow: { width: number; lines: number };
}

/** Lines for a wide and a narrow page. A line break that somebody typed stays one on both. */
export function fit(text: string, measure: Measure, leading = 0.9): Fitted {
  const typed = text
    .split("\n")
    .map(tokens)
    .filter((words) => words.length);
  // Where signs stand above and below the letters, a line takes more of the height.
  const high = (lines: number) => (leading > 1 ? Math.round((lines * leading * 100) / 0.9) / 100 : lines);
  if (!typed.length) return { words: [], wide: { width: 1, lines: 1 }, narrow: { width: 1, lines: 1 } };
  if (typed.length > 1) {
    const size = { width: Math.max(...typed.map((words) => measure(joined(words)))), lines: high(typed.length) };
    return { words: typed.flatMap((words, line) => words.map((word, at) => ({ ...word, cut: line && !at ? ("both" as const) : undefined }))), wide: size, narrow: size };
  }
  const [words] = typed;
  const wide = best(words, measure, 2.7, leading, 3);
  const narrow = best(words, measure, 1.1, leading, 5);
  return {
    words: words.map((word, at) => {
      const [inWide, inNarrow] = [at > 0 && wide.starts.includes(at), at > 0 && narrow.starts.includes(at)];
      return { ...word, cut: inWide ? (inNarrow ? "both" : "wide") : inNarrow ? "narrow" : undefined };
    }),
    wide: { width: wide.width, lines: high(wide.starts.length) },
    narrow: { width: narrow.width, lines: high(narrow.starts.length) },
  };
}
