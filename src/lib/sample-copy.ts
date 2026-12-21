import { locale, t } from "@/i18n";
import type { PageConfig } from "./types";

// Keep provenance out of the public project file. Only fields created by the
// builder get a translation key. Imported text never goes through the dictionary.
type Sources = Map<string, string>;
const sources = new WeakMap<PageConfig, Sources>();
const units = ["days", "hours", "minutes", "seconds"] as const;

export const sampleFooter = (name: string) => `© {year} ${name}. ${t("All rights reserved.")}`;
export const titlePrefix = (name: string) => `${name || t("My site")} — `;

function fields(c: PageConfig) {
  const values = new Map<string, string>();
  for (const key of ["eyebrow", "headline", "description", "progressLabel", "statusMessage", "priceNote"] as const)
    values.set("content." + key, c.content[key]);
  for (const key of ["buttonLabel", "placeholder", "successMessage", "errorMessage", "privacyNote"] as const)
    values.set("form." + key, c.form[key]);
  for (const key of ["label", "expiredMessage"] as const) values.set("countdown." + key, c.countdown[key]);
  for (const key of units) values.set("units." + key, c.countdown.units[key]);
  for (const item of c.content.highlights) values.set("highlight." + item.id, item.text);
  for (const item of c.buttons) {
    values.set("button." + item.id, item.label);
    values.set("url." + item.id, item.url);
  }
  for (const item of c.footer.links) values.set("link." + item.id, item.label);
  values.set("seo.description", c.seo.description);
  values.set("seo.title", c.seo.title);
  values.set("seo.lang", c.seo.lang);
  values.set("footer.text", c.footer.text);
  return values;
}

export function seedBase(c: PageConfig) {
  const keys = fields(c);
  keys.set("seo.title", "Coming soon");
  keys.set("footer.text", "All rights reserved.");
  sources.set(c, keys);
  return c;
}

export function seedPage(previous: PageConfig, next: PageConfig, preset: {
  content: object; countdown: object; form: object; seoTitleSuffix: string;
}) {
  const keys = new Map(sources.get(previous));
  const values = fields(next);
  for (const key of keys.keys()) if (!values.has(key)) keys.delete(key);
  for (const [path, value] of values) {
    const [group, field] = path.split(".");
    if (group === "highlight" || group === "button" ||
      (group === "content" || group === "form" || group === "countdown") && Object.hasOwn(preset[group], field)) {
      keys.set(path, value);
    }
  }
  for (const b of next.buttons) {
    if (b.url === "mailto:hello@example.com?subject=Domain%20inquiry") keys.set("url." + b.id, "Domain inquiry");
  }
  keys.set("seo.title", preset.seoTitleSuffix);
  keys.set("seo.description", next.seo.description);
  sources.set(next, keys);
  return localizeSamples(next);
}

export function retainSamples(previous: PageConfig, next: PageConfig): PageConfig {
  if (sources.has(next)) return next;
  const before = fields(previous);
  const keys = new Map<string, string>();
  const prior = sources.get(previous);
  for (const [path, value] of fields(next)) {
    const source = prior?.get(path);
    const renamed = previous.brand.name !== next.brand.name && (path === "footer.text" || path === "seo.title");
    if (source && (renamed || before.get(path) === value)) keys.set(path, source);
    // New list items start with library text. Track by ID across reordering.
    if (!before.has(path) && /^(highlight|button|link)\./.test(path)) keys.set(path, value);
  }
  sources.set(next, keys);
  return localizeSamples(next);
}

export function localizeSamples(c: PageConfig): PageConfig {
  const keys = sources.get(c);
  if (!keys?.size) return c;
  const read = (path: string, fallback: string) => {
    const source = keys.get(path);
    return source ? t(source) : fallback;
  };
  const content = { ...c.content };
  const form = { ...c.form };
  const countdown = { ...c.countdown, units: { ...c.countdown.units } };
  for (const key of ["eyebrow", "headline", "description", "progressLabel", "statusMessage", "priceNote"] as const)
    content[key] = read("content." + key, content[key]);
  for (const key of ["buttonLabel", "placeholder", "successMessage", "errorMessage", "privacyNote"] as const)
    form[key] = read("form." + key, form[key]);
  for (const key of ["label", "expiredMessage"] as const) countdown[key] = read("countdown." + key, countdown[key]);
  for (const key of units) countdown.units[key] = read("units." + key, countdown.units[key]);
  content.highlights = c.content.highlights.map(h => ({ ...h, text: read("highlight." + h.id, h.text) }));
  const next = {
    ...c, content, countdown, form,
    buttons: c.buttons.map(b => ({
      ...b, label: read("button." + b.id, b.label),
      url: keys.has("url." + b.id) ? "mailto:hello@example.com?subject=" + encodeURIComponent(t("Domain inquiry")) : b.url,
    })),
    footer: {
      ...c.footer,
      text: keys.has("footer.text") ? sampleFooter(c.brand.name) : c.footer.text,
      links: c.footer.links.map(l => ({ ...l, label: read("link." + l.id, l.label) })),
    },
    seo: {
      ...c.seo,
      lang: keys.has("seo.lang") ? locale() : c.seo.lang,
      title: keys.has("seo.title") ? titlePrefix(c.brand.name) + read("seo.title", "") : c.seo.title,
      description: read("seo.description", c.seo.description),
    },
  };
  sources.set(next, keys);
  return next;
}

// A local-only sidecar lets a saved draft follow later language changes.
// Check the saved value as well as the path in case a second tab edited it.
export function sampleMetadata(c: PageConfig) {
  const keys = sources.get(c);
  if (!keys?.size) return null;
  const values = fields(c);
  return JSON.stringify(Array.from(keys, ([path, key]) => [path, key, values.get(path)]));
}

export function restoreSamples(c: PageConfig, raw: string | null) {
  if (!raw) return c;
  try {
    const values = fields(c);
    const keys = new Map<string, string>();
    for (const [path, key, value] of JSON.parse(raw)) {
      if (typeof key === "string" && values.has(path) && values.get(path) === value) keys.set(path, key);
    }
    sources.set(c, keys);
    return localizeSamples(c);
  } catch {
    return c;
  }
}
