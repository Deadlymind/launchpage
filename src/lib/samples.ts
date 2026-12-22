// Sample texts follow the language of the visitor until somebody writes their
// own. Beside each page we keep which of its texts are still samples, and under
// which English text the dictionary knows them. That note never leaves the app.
import { locale, t } from "@/i18n";
import type { BlockItem, PageConfig } from "./types";

/** From the place of a text in the page to its English original. */
export type Samples = Readonly<Record<string, string>>;

/** A page, and what in it is still a sample. */
export interface Doc {
  config: PageConfig;
  samples: Samples;
}

const groups = {
  content: ["eyebrow", "headline", "description", "progressLabel", "statusMessage", "price", "priceNote"],
  form: ["buttonLabel", "placeholder", "successMessage", "errorMessage", "privacyNote"],
  countdown: ["label", "expiredMessage"],
  seo: ["title", "description", "lang"],
  footer: ["text"],
  brand: ["name"],
} as const;
const units = ["days", "hours", "minutes", "seconds"] as const;
const itemFields = ["title", "text", "note", "price", "label"] as const satisfies readonly (keyof BlockItem)[];

/** Every text of a page by its place, such as "content.headline" or "highlight.<id>". */
export function textsOf(config: PageConfig): Map<string, string> {
  const texts = new Map<string, string>();
  for (const [group, fields] of Object.entries(groups)) {
    for (const field of fields) texts.set(`${group}.${field}`, (config[group as keyof typeof groups] as unknown as Record<string, string>)[field]);
  }
  for (const unit of units) texts.set(`units.${unit}`, config.countdown.units[unit]);
  for (const one of config.content.highlights) texts.set(`highlight.${one.id}`, one.text);
  for (const one of config.buttons) texts.set(`button.${one.id}`, one.label).set(`url.${one.id}`, one.url);
  for (const one of config.footer.links) texts.set(`link.${one.id}`, one.label);
  for (const block of config.blocks) {
    texts.set(`block.${block.id}.title`, block.title).set(`block.${block.id}.text`, block.text);
    for (const item of block.items) for (const field of itemFields) texts.set(`item.${item.id}.${field}`, item[field]);
  }
  return texts;
}

/** Replaces only what differs, so that an unchanged part stays the same object. */
function patched<T extends object>(source: T, changes: Partial<T>): T {
  const real = Object.entries(changes).filter(([key, value]) => value !== undefined && value !== source[key as keyof T]);
  return real.length ? { ...source, ...Object.fromEntries(real) } : source;
}
function mapped<T>(list: T[], change: (one: T) => T): T[] {
  const next = list.map(change);
  return next.some((one, at) => one !== list[at]) ? next : list;
}

/** The page with other texts at these places. Places that do not exist are ignored. */
export function withTexts(config: PageConfig, changes: Readonly<Record<string, string>>): PageConfig {
  const group = <K extends keyof typeof groups>(name: K): PageConfig[K] =>
    patched(config[name] as object, Object.fromEntries(groups[name].map((field) => [field, changes[`${name}.${field}`]]))) as PageConfig[K];
  const content = group("content");
  const countdown = group("countdown");
  const footer = group("footer");
  return patched(config, {
    brand: group("brand"),
    form: group("form"),
    seo: group("seo"),
    content: patched(content, { highlights: mapped(content.highlights, (one) => patched(one, { text: changes[`highlight.${one.id}`] })) }),
    countdown: patched(countdown, { units: patched(countdown.units, Object.fromEntries(units.map((unit) => [unit, changes[`units.${unit}`]]))) }),
    footer: patched(footer, { links: mapped(footer.links, (one) => patched(one, { label: changes[`link.${one.id}`] })) }),
    buttons: mapped(config.buttons, (one) => patched(one, { label: changes[`button.${one.id}`], url: changes[`url.${one.id}`] })),
    // The headline that is shown is one of those that are compared.
    headlines: changes["content.headline"] === undefined ? config.headlines : mapped(config.headlines, (one) => (one.id === config.headline ? patched(one, { text: changes["content.headline"] }) : one)),
    blocks: mapped(config.blocks, (block) =>
      patched(block, {
        title: changes[`block.${block.id}.title`],
        text: changes[`block.${block.id}.text`],
        items: mapped(block.items, (item) => patched(item, Object.fromEntries(itemFields.map((field) => [field, changes[`item.${item.id}.${field}`]])))),
      }),
    ),
  });
}

/** A sample in the language of the visitor, with the name of the page in it. */
function sampleText(place: string, key: string, config: PageConfig): string {
  const name = config.brand.name.trim() || t("My site");
  if (place === "seo.lang") return locale();
  if (place === "brand.name") return key;
  if (place === "footer.text") return `© {year} ${name}. ${t(key)}`;
  if (place.startsWith("url.")) return `mailto:hello@example.com?subject=${encodeURIComponent(t(key))}`;
  // Titles that an earlier version made: the name, a dash and what kind of page it is.
  if (place === "seo.title" && !key.includes("{name}")) return `${name} — ${t(key)}`;
  return t(key, { name });
}

export function localize(doc: Doc): Doc {
  const config = withTexts(doc.config, Object.fromEntries(Object.entries(doc.samples).map(([place, key]) => [place, sampleText(place, key, doc.config)])));
  return config === doc.config ? doc : { ...doc, config };
}

/** What a change returns: the new page, and for new entries which of their texts are samples. */
export type Changed = PageConfig | { config: PageConfig; samples: Samples };
export type Change = (config: PageConfig) => Changed;

/** Applies a change. A sample that somebody wrote over is theirs from then on. The others follow the name. */
export function editDoc(doc: Doc, change: Change): Doc {
  const result = change(doc.config);
  const [config, added] = "samples" in result ? [result.config, result.samples] : [result, {}];
  if (config === doc.config) return doc;
  const [before, after] = [textsOf(doc.config), textsOf(config)];
  const kept = Object.entries(doc.samples).filter(([place]) => after.has(place) && after.get(place) === before.get(place));
  return localize({ config, samples: { ...Object.fromEntries(kept), ...added } });
}

/** The note as version 1 of the app stored it: place, English text, and the text that was there then. */
export function readOldSamples(config: PageConfig, raw: string | null): Samples {
  if (!raw) return {};
  try {
    const list: unknown = JSON.parse(raw);
    const texts = textsOf(config);
    return Object.fromEntries(
      (Array.isArray(list) ? list : []).flatMap((entry: unknown): [string, string][] =>
        Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "string" && texts.get(entry[0]) === entry[2] ? [[entry[0], entry[1]]] : [],
      ),
    );
  } catch {
    return {};
  }
}
