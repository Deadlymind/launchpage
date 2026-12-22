import { t } from "@/i18n";
import { svgIcon, UI_ICONS } from "../icons";
import type { Asset, BlockKind, PageConfig } from "../types";
import type { Fitted, Measure } from "./fit";
import { safeUrl } from "./urls";

export interface Context {
  config: PageConfig;
  /** page: as visitors get it. edit: in the workspace, where a click selects a part. still: a picture of the page that does nothing. */
  mode: "page" | "edit" | "still";
  now: number;
  measure: Measure;
  fitted: Fitted | null;
  parts: Set<string>;
  blocks: Set<BlockKind>;
  notices: boolean;
  /** Address of an uploaded file, which goes into the page or next to it. */
  file: (asset: Asset, name: string) => string;
}

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Marks a part of the page, so that a click in the workspace finds its settings. */
export const mark = (ctx: Context, id: string): string => (ctx.mode === "edit" ? ` data-part="${esc(id)}"` : "");
/** Marks a text that can be typed on the page itself. */
export const words = (ctx: Context, path: string): string => (ctx.mode === "edit" ? ` data-words="${esc(path)}"` : "");

export const icon = svgIcon;
export const icons = UI_ICONS;

/** A link, or in a still picture something that only looks like one. */
export function link(ctx: Context, href: string, inside: string, look = "", more = ""): string {
  if (ctx.mode === "still") return `<span${look ? ` class="${look}"` : ""}>${inside}</span>`;
  return `<a${look ? ` class="${look}"` : ""} href="${esc(safeUrl(href))}"${more}>${inside}</a>`;
}

export const newTab = ' target="_blank" rel="noopener noreferrer"';

/** A hint that only the maker of the page sees. */
export const notice = (ctx: Context, title: string, body: string): string => (ctx.notices ? `<div class="lp-notice" role="note"><strong>${esc(t(title))}</strong>${esc(t(body))}</div>` : "");

/** Headings are paragraphs in a still picture: the page around it has its own. */
export const heading = (ctx: Context, level: 1 | 2 | 3, look: string, inside: string, more = ""): string => {
  const tag = ctx.mode === "still" ? "p" : `h${level}`;
  return `<${tag}${look ? ` class="${look}"` : ""}${more}>${inside}</${tag}>`;
};
