// Pictures of a page made of the page itself: the posters on the wall, the
// three widths, the versions, and the card that other sites show with a link.
// They are drawn by the same renderer, but do nothing and react to the size of
// their own sheet instead of the window.
import { formatDate } from "../timezone";
import type { PageConfig } from "../types";
import { esc } from "./context";
import { fontStack, leading, tracking } from "./css";
import type { Measure } from "./fit";
import { drawPage, fitHeadline, longestWord } from "./index";
import { fittedHtml, flowingHtml, headlineOf } from "./parts";

export interface Sheet {
  /** Size of the page in its own pixels, before it is scaled. */
  width: number;
  height: number;
}

/** A sheet of paper in the A sizes. */
export const POSTER: Sheet = { width: 620, height: 877 };
export const CARD: Sheet = { width: 1200, height: 630 };

/** Rules for a window, turned into rules for a box of the same size. */
export function forSheet(css: string, root = ":host"): string {
  return css
    // Not inside pictures, whose letters may look like a unit.
    .replace(/url\("data:[^"]*"\)|(\d)[dsl]?v(w|h|min|max)\b/g, (all, digit?: string, unit?: string) => (digit ? `${digit}cq${unit}` : all))
    .replaceAll("@media (max-width:", "@container sheet (max-width:")
    .replaceAll("position:fixed", "position:absolute")
    .replace(/^:root\{/m, `${root}{`);
}

export interface StillOptions extends Sheet {
  measure?: Measure;
  now?: number;
  /** Rules that come last, for a picture of only one part. */
  css?: string;
}

/** Markup and rules of a still page, to be put into a shadow root. The sheet is scaled by `--lp-scale` of the element around it. */
export function renderStill(config: PageConfig, options: StillOptions): string {
  const drawn = drawPage(config, { target: "inline", mode: "still", measure: options.measure, now: options.now });
  return `<style>${forSheet(drawn.css)}
:host{display:block;position:relative;overflow:hidden}
.lp-sheet{position:absolute;top:0;left:0;width:${options.width}px;height:${options.height}px;overflow:hidden;container:sheet/size;transform:scale(var(--lp-scale,1));transform-origin:0 0;pointer-events:none}
*,*::before,*::after{animation:none!important;transition:none!important}${options.css ?? ""}</style><div class="lp-sheet"><div class="lp-body" lang="${esc(drawn.lang)}" dir="${drawn.dir}">${drawn.html}</div></div>`;
}

/** Puts another name into a still page that is already on screen, without drawing the rest again. */
export function renameStill(root: ParentNode, config: PageConfig, measure?: Measure): void {
  const put = (node: Element | null, html: string) => {
    if (node && node.innerHTML !== html) node.innerHTML = html;
  };
  put(root.querySelector("[data-name]"), esc(config.brand.name));
  const headline = root.querySelector<HTMLElement>(".lp-headline");
  const fitted = fitHeadline(config, measure);
  put(headline, fitted ? fittedHtml(fitted) : flowingHtml(headlineOf(config)));
  headline?.style.setProperty("--lp-word", longestWord(config, measure).toFixed(3));
  // The new name can be written in other letters.
  root.querySelector<HTMLElement>(".lp-body")?.style.setProperty("--lp-heading", fontStack(config.design.headingFont, config));
  headline?.style.setProperty("line-height", String(leading(config, !fitted)));
  headline?.style.setProperty("letter-spacing", `${tracking(config)}em`);
  if (headline && fitted) {
    headline.style.setProperty("--lp-fw", String(fitted.wide.width));
    headline.style.setProperty("--lp-fwl", String(fitted.wide.lines));
    headline.style.setProperty("--lp-fn", String(fitted.narrow.width));
    headline.style.setProperty("--lp-fnl", String(fitted.narrow.lines));
  }
  put(root.querySelector("[data-footer]"), esc(config.footer.text).replace(/\{year\}/g, String(new Date().getFullYear())));
}

/** The page as a card of 1200 × 630: the name, the headline as large as it goes, and the date. */
export function cardConfig(config: PageConfig): PageConfig {
  const { content, countdown, design, seo } = config;
  const date = countdown.enabled ? formatDate(countdown.target, countdown.timezone, seo.lang) : "";
  const short = Array.from(content.description.replace(/\s+/g, " ").trim());
  return {
    ...config,
    content: {
      ...content,
      description: date || (short.length > 110 ? `${short.slice(0, 108).join("").replace(/\s+\S*$/, "")}…` : short.join("")),
      showStatus: false,
      showProgress: false,
      showHighlights: false,
      showPrice: content.showPrice,
    },
    countdown: { ...countdown, enabled: false },
    form: { ...config.form, enabled: false },
    contact: { ...config.contact, show: false },
    socials: [],
    buttons: [],
    blocks: [],
    footer: { ...config.footer, enabled: false },
    design: { ...design, layout: "poster", headlineScale: "fit" },
  };
}
