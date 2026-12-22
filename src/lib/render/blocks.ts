// The sections below the first screen.
import type { Block, BlockItem } from "../types";
import { type Context, esc, heading, link, mark, notice, words } from "./context";

const paragraphs = (text: string): string[] =>
  text
    .split(/\n{2,}/)
    .map((one) => one.trim())
    .filter(Boolean);
const lines = (text: string): string => esc(text.trim()).replace(/\n/g, "<br>");

/** Whether an entry has what its block prints. Empty ones are left out of the page. */
export function filled(block: Block, item: BlockItem): boolean {
  if (block.kind === "pictures") return item.image !== null;
  if (block.kind === "quote") return item.text.trim() !== "";
  return item.title.trim() !== "";
}

/** Whether a block would be empty on the page. */
export const isEmpty = (block: Block): boolean => (block.kind === "text" ? !block.title.trim() && !block.text.trim() : !block.items.some((item) => filled(block, item)));

function face(ctx: Context, item: BlockItem, name: string): string {
  const initials = Array.from(item.title.trim().split(/\s+/).slice(0, 2), (word) => Array.from(word)[0] ?? "").join("");
  return `<span class="lp-face"${item.image ? "" : ' aria-hidden="true"'}>${item.image ? `<img src="${esc(ctx.file(item.image, name))}" alt="${esc(item.title)}" loading="lazy">` : esc(initials.toUpperCase())}</span>`;
}

function itemsHtml(ctx: Context, block: Block, number: number): string {
  const items = block.items.filter((item) => filled(block, item));
  const say = (item: BlockItem, field: string) => words(ctx, `item.${item.id}.${field}`);
  const text = (item: BlockItem) => (item.text.trim() ? `<p${say(item, "text")}>${lines(item.text)}</p>` : "");
  const list = (inside: string[], look = "") => `<ul class="lp-list${look}">${inside.map((one) => (one.startsWith("<li") ? one : `<li>${one}</li>`)).join("")}</ul>`;
  switch (block.kind) {
    case "features":
      return list(items.map((item) => heading(ctx, 3, "", esc(item.title), say(item, "title")) + text(item)));
    case "questions":
      return list(
        items.map((item) =>
          ctx.mode === "still"
            ? `<p class="lp-summary">${esc(item.title)}</p>`
            : `<details><summary><span${say(item, "title")}>${esc(item.title)}</span></summary>${text(item)}</details>`,
        ),
      );
    case "pictures":
      return list(
        items.map((item, at) => `<figure><img src="${esc(item.image ? ctx.file(item.image, `picture-${number}-${at + 1}`) : "")}" alt="${esc(item.title)}" loading="lazy">${item.text.trim() ? `<figcaption${say(item, "text")}>${lines(item.text)}</figcaption>` : ""}</figure>`),
        ` lp-few-${items.length}`,
      );
    case "team":
      return list(items.map((item, at) => `${face(ctx, item, `person-${number}-${at + 1}`)}${heading(ctx, 3, "", esc(item.title), say(item, "title"))}${text(item)}`));
    case "quote":
      return list(
        items.map(
          (item, at) =>
            `<figure><blockquote${say(item, "text")}>${lines(item.text)}</blockquote>${
              item.title.trim() ? `<figcaption>${item.image ? face(ctx, item, `person-${number}-${at + 1}`) : ""}<div>${esc(item.title)}${item.note.trim() ? `<span>${esc(item.note)}</span>` : ""}</div></figcaption>` : ""
            }</figure>`,
        ),
      );
    case "prices":
      ctx.parts.add("button");
      return list(
        items.map((item) => {
          const included = item.text
            .split("\n")
            .map((one) => one.trim())
            .filter(Boolean);
          return `<li${item.strong ? ' class="is-strong"' : ""}>${heading(ctx, 3, "", esc(item.title), say(item, "title"))}${item.price.trim() ? `<p class="lp-plan-price"${say(item, "price")}>${esc(item.price)}</p>` : ""}${item.note.trim() ? `<p${say(item, "note")}>${esc(item.note)}</p>` : ""}${
            included.length ? `<ul class="lp-plan-list">${included.map((one) => `<li>${esc(one)}</li>`).join("")}</ul>` : ""
          }${item.label.trim() ? link(ctx, item.url, `<span${say(item, "label")}>${esc(item.label)}</span>`, "lp-btn") : ""}</li>`;
        }),
      );
    case "text":
      return "";
  }
}

export function blocksHtml(ctx: Context): string {
  const drawn = ctx.config.blocks.flatMap((block, at): string[] => {
    if (block.hidden) return [];
    const id = `block.${block.id}`;
    const head = block.title.trim() ? heading(ctx, 2, "lp-title", esc(block.title), words(ctx, `${id}.title`)) : "";
    if (isEmpty(block)) {
      if (!ctx.notices) return [];
      ctx.blocks.add("text");
      return [`<section class="lp-block lp-b-text"${mark(ctx, id)}><div>${head}${notice(ctx, "This section is still empty", "Fill in at least one entry. Until then it is left out of the page.")}</div></section>`];
    }
    ctx.blocks.add(block.kind);
    const inside =
      block.kind === "text"
        ? `${head}${block.text.trim() ? `<div class="lp-prose"${words(ctx, `${id}.text`)}>${paragraphs(block.text).map((one) => `<p>${lines(one)}</p>`).join("")}</div>` : ""}`
        : `${head || block.text.trim() ? `<div>${head}${block.text.trim() ? `<p class="lp-lead"${words(ctx, `${id}.text`)}>${lines(block.text)}</p>` : ""}</div>` : ""}${itemsHtml(ctx, block, at + 1)}`;
    return [`<section class="lp-block lp-b-${block.kind} lp-tone-${block.tone}"${mark(ctx, id)}><div>${inside}</div></section>`];
  });
  return drawn.length ? `<div class="lp-blocks">\n${drawn.join("\n")}\n</div>` : "";
}
