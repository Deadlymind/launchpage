// The look over the page before it goes out. Everything here is computed from
// the page itself; nothing is sent anywhere.
import { plural, t } from "@/i18n";
import { blockInfo, blockName } from "./blocks";
import type { Rgb } from "./colour";
import { futureTarget } from "./defaults";
import { getPlatform } from "./icons";
import { coverFor, type Ink, legible, pairsOf, ratioText } from "./legibility";
import { formState, isValidEndpoint, safeUrl } from "./render";
import { filled, isEmpty } from "./render/blocks";
import type { Change, Doc } from "./samples";
import { zonedToEpoch } from "./timezone";
import type { Asset, PageConfig } from "./types";

/** stop: visitors would run into it. look: worth a moment. good: checked and fine. */
export type Level = "stop" | "look" | "good";

export interface Check {
  id: string;
  level: Level;
  title: string;
  detail: string;
  /** The part of the page to open, and the field in it to go to. */
  part: string;
  field?: string;
  fix?: { label: string; change: Change } | { label: string; action: "share" };
}

const patch = <K extends keyof PageConfig>(key: K, values: Partial<PageConfig[K]>): Change => (config) => ({ ...config, [key]: { ...(config[key] as object), ...values } });

/** Whether an address leads anywhere but to a front page that says nothing about this page. */
function deadLink(url: string): "empty" | "example" | "home" | null {
  const clean = url.trim();
  if (!clean || safeUrl(clean) === "#") return "empty";
  if (/(^|[/@.])example\.(com|org|net)\b/i.test(clean) || /\.example\b/i.test(clean)) return "example";
  return null;
}

/** The front page of a social network instead of somebody's own page there. */
function onlyPlatform(url: string): boolean {
  try {
    const { pathname, search, hostname } = new URL(safeUrl(url));
    return /(^|\.)(facebook|instagram|x|twitter|linkedin|youtube|tiktok|github|threads|pinterest|reddit|twitch|snapchat|medium|dribbble|behance|whatsapp|discord|telegram|t|wa)\.(com|net|org|tv|me|gg)$/i.test(hostname) && pathname.replace(/\/+$/, "") === "" && !search;
  } catch {
    return false;
  }
}

/** Every file inside a page with the name it has for the person. */
export function assetsOf(config: PageConfig): { asset: Asset; part: string }[] {
  const { brand, design, seo, blocks } = config;
  const list: { asset: Asset | null; part: string }[] = [
    { asset: brand.logo, part: "brand" },
    { asset: design.background.kind === "image" ? design.background.image : null, part: "background" },
    { asset: seo.favicon, part: "search" },
    ...blocks.filter((block) => !block.hidden).flatMap((block) => block.items.map((item) => ({ asset: item.image, part: `block.${block.id}` }))),
  ];
  return list.flatMap(({ asset, part }) => (asset ? [{ asset, part }] : []));
}

export const bytesOf = (dataUrl: string): number => Math.round((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75);

const inkNames: Record<Ink, string> = { textColor: "Text", mutedColor: "Muted text", accentTextColor: "Text on accent", accentColor: "Accent colour" };

const day = 86_400_000;

export function runChecks({ config, samples }: Doc, options: { now: number; photo?: readonly Rgb[]; size?: (bytes: number) => string }): Check[] {
  const { brand, content, countdown, form, contact, seo } = config;
  const checks: Check[] = [];
  const add = (check: Check) => checks.push(check);
  const size = options.size ?? ((bytes) => `${(bytes / 1_000_000).toFixed(1)} MB`);

  // Name and title
  const title = seo.title.trim() || brand.name.trim();
  if (!title) add({ id: "title", level: "stop", part: "search", field: "seo.title", title: t("The page has no title"), detail: t("Browser tabs and search results would show “Coming soon” and nothing else.") });
  else if (title.length > 60) add({ id: "title", level: "look", part: "search", field: "seo.title", title: t("The title is long"), detail: t("Search engines cut it after about 60 letters. This one has {count}.", { count: title.length }) });
  else add({ id: "title", level: "good", part: "search", field: "seo.title", title: t("The page has a title"), detail: title });

  const description = seo.description.trim() || content.description.trim();
  if (!description) add({ id: "description", level: "look", part: "search", field: "seo.description", title: t("No description for search results"), detail: t("Without one, search engines pick a sentence from the page themselves.") });
  else if (description.length > 160) add({ id: "description", level: "look", part: "search", field: "seo.description", title: t("The description is long"), detail: t("Search engines cut it after about 160 letters. This one has {count}.", { count: description.length }) });
  else add({ id: "description", level: "good", part: "search", field: "seo.description", title: t("Search results have a description"), detail: description });

  // Texts that are still ours
  const shown = visibleSamples(config, samples);
  if (shown.length) {
    const first = shown[0];
    add({
      id: "samples",
      level: "look",
      part: first.part,
      field: first.place,
      title: plural(shown.length, "{count} text is still our example", "{count} texts are still our examples"),
      detail: t("Click a text on the page to write your own. The first one is “{text}”.", { text: shorten(first.text) }),
    });
  } else add({ id: "samples", level: "good", part: "intro", field: "content.headline", title: t("All texts are your own"), detail: t("None of our example sentences is left on the page.") });

  // The form
  const state = formState(config);
  if (state === "missing" || state === "invalid") {
    add({
      id: "form",
      level: "stop",
      part: "form",
      field: "form.endpoint",
      title: state === "missing" ? t("The signup form has no address") : t("The address of the signup form is not valid"),
      detail: t("The download leaves the form out until it knows where to send signups."),
      fix: contact.email.trim() && !deadLink(contact.email) ? { label: t("Show an email button instead"), change: patch("form", { fallback: "mailto" }) } : { label: t("Take the form off the page"), change: patch("form", { enabled: false }) },
    });
  } else if (state === "ready" && deadLink(form.endpoint)) {
    add({ id: "form", level: "stop", part: "form", field: "form.endpoint", title: t("The signup form still has an example address"), detail: t("Signups would go nowhere. Enter the address your form service gave you.") });
  } else if (state === "ready" && /^http:/i.test(form.endpoint.trim())) {
    add({
      id: "form",
      level: "stop",
      part: "form",
      field: "form.endpoint",
      title: t("The signup form sends without encryption"),
      detail: t("Browsers block an http address on a secure page."),
      fix: { label: t("Use https"), change: patch("form", { endpoint: form.endpoint.trim().replace(/^http:/i, "https:") }) },
    });
  } else if (state === "ready") add({ id: "form", level: "good", part: "form", field: "form.endpoint", title: t("Signups have somewhere to go"), detail: new URL(form.endpoint.trim()).host });

  // The date
  if (countdown.enabled) {
    const target = zonedToEpoch(countdown.target, countdown.timezone);
    const month = { label: t("Move it to 30 days from now"), change: patch("countdown", { target: futureTarget(24 * 30, countdown.timezone, options.now, countdown.target.split("T")[1]) }) };
    if (!Number.isFinite(target)) add({ id: "date", level: "stop", part: "countdown", field: "countdown.target", title: t("The countdown has no valid date"), detail: t("Without one it is left out of the page."), fix: month });
    else if (target <= options.now) add({ id: "date", level: "stop", part: "countdown", field: "countdown.target", title: t("The date has already passed"), detail: t("Visitors would see the end of the countdown straight away."), fix: month });
    else if (countdown.onExpire === "redirect" && (safeUrl(countdown.redirectUrl) === "#" || deadLink(countdown.redirectUrl)))
      add({ id: "date", level: "stop", part: "countdown", field: "countdown.redirectUrl", title: t("The countdown has nowhere to send visitors"), detail: t("It is set to open an address at the end, but there is none."), fix: { label: t("Show a message instead"), change: patch("countdown", { onExpire: "message" }) } });
    else {
      const days = Math.floor((target - options.now) / day);
      add({ id: "date", level: "good", part: "countdown", field: "countdown.target", title: t("The date is in the future"), detail: days ? plural(days, "{count} day to go", "{count} days to go") : t("Less than a day to go") });
    }
  }

  // Links
  const links: { url: string; name: string; part: string; field: string }[] = [
    ...config.buttons.filter((one) => one.label.trim()).map((one) => ({ url: one.url, name: one.label, part: "buttons", field: `url.${one.id}` })),
    ...config.socials.filter((one) => one.url.trim()).map((one) => ({ url: one.url, name: getPlatform(one.platform).label, part: "social", field: `social.${one.id}` })),
    ...(config.footer.enabled ? config.footer.links.filter((one) => one.label.trim()).map((one) => ({ url: one.url, name: one.label, part: "footer", field: `url.${one.id}` })) : []),
    ...config.blocks
      .filter((block) => !block.hidden && block.kind === "prices")
      .flatMap((block) => block.items.filter((item) => item.label.trim() && filled(block, item)).map((item) => ({ url: item.url, name: item.label, part: `block.${block.id}`, field: `item.${item.id}.url` }))),
    ...(contact.show && contact.email.trim() ? [{ url: contact.email, name: contact.email, part: "contact", field: "contact.email" }] : []),
  ];
  let dead = 0;
  for (const link of links) {
    const why = deadLink(link.url) ?? (link.part === "social" && onlyPlatform(link.url) ? "home" : null);
    if (!why) continue;
    dead += 1;
    add({
      id: `link.${link.field}`,
      level: "stop",
      part: link.part,
      field: link.field,
      title: why === "example" && link.part === "contact" ? t("The email address is still our example") : t("“{name}” leads nowhere", { name: shorten(link.name) }),
      detail: why === "empty" ? t("It has no address yet.") : why === "example" ? t("Its address is still an example.") : t("It opens the front page of the network, not your page there."),
    });
  }
  if (links.length && !dead) add({ id: "links", level: "good", part: links[0].part, field: links[0].field, title: t("Every link has an address"), detail: plural(links.length, "{count} link looked at. Whether the pages behind them exist, only a click can tell.", "{count} links looked at. Whether the pages behind them exist, only a click can tell.") });

  // Contrast
  const weak = pairsOf(config, options.photo).filter((pair) => pair.ratio < pair.wanted);
  if (weak.length) {
    const colours = legible(config, options.photo);
    const cover = colours || !options.photo?.length ? null : coverFor(config, options.photo);
    const [pair] = [...weak].sort((a, b) => a.ratio / a.wanted - b.ratio / b.wanted);
    add({
      id: "contrast",
      level: "stop",
      part: cover ? "background" : "colours",
      field: cover ? "background.overlayOpacity" : `design.${pair.ink}`,
      title: t("Some text is hard to read"),
      detail: t("{colour} has a contrast of {ratio} to 1 where it needs {wanted} to 1.", { colour: t(inkNames[pair.ink]), ratio: ratioText(pair.ratio, pair.wanted), wanted: ratioText(pair.wanted, pair.wanted) }),
      fix: colours
        ? { label: t("Use the nearest readable colour"), change: patch("design", colours) }
        : cover
          ? { label: t("Cover the photo more"), change: (now) => ({ ...now, design: { ...now.design, background: { ...now.design.background, overlayOpacity: cover } } }) }
          : undefined,
    });
  } else {
    const least = Math.min(...pairsOf(config, options.photo).filter((pair) => pair.wanted === 4.5).map((pair) => pair.ratio));
    add({ id: "contrast", level: "good", part: "colours", field: "design.textColor", title: t("All text can be read"), detail: t("The weakest contrast is {ratio} to 1. The rule asks for 4.5.", { ratio: ratioText(least, 4.5) }) });
  }

  // Sharing
  if (!seo.sharePicture) add({ id: "share", level: "look", part: "search", field: "seo.sharePicture", title: t("No picture for sharing"), detail: t("Chats and social networks show a link with a picture much larger."), fix: { label: t("Make one from this page"), action: "share" } });
  else if (!isValidEndpoint(seo.siteUrl))
    add({ id: "share", level: "look", part: "search", field: "seo.siteUrl", title: t("The picture for sharing needs the address of your site"), detail: t("Other sites only show it when they know the full address it is at.") });
  else add({ id: "share", level: "good", part: "search", field: "seo.sharePicture", title: t("There is a picture for sharing"), detail: new URL(seo.siteUrl.trim()).host });
  if (seo.siteUrl.trim() && !isValidEndpoint(seo.siteUrl)) add({ id: "address", level: "look", part: "search", field: "seo.siteUrl", title: t("The address of your site is not complete"), detail: t("It has to begin with https://") });

  // Search engines
  const outage = config.pageType === "maintenance" || config.pageType === "service-unavailable";
  if (seo.noindex && !outage)
    add({ id: "index", level: "look", part: "search", field: "seo.noindex", title: t("Search engines are asked to stay away"), detail: t("Nobody will find this page through a search."), fix: { label: t("Let them list it"), change: patch("seo", { noindex: false }) } });
  else if (!seo.noindex && outage)
    add({ id: "index", level: "look", part: "search", field: "seo.noindex", title: t("Search engines may list this notice"), detail: t("It would stay in the results after the work is done."), fix: { label: t("Keep it out of the results"), change: patch("seo", { noindex: true }) } });

  // Sections and pictures
  for (const block of config.blocks) {
    if (block.hidden) continue;
    if (isEmpty(block)) {
      add({
        id: `empty.${block.id}`,
        level: "look",
        part: `block.${block.id}`,
        title: t("“{name}” is empty", { name: shorten(blockName(block)) }),
        detail: t("Empty sections are left out of the download."),
        fix: { label: t("Remove the section"), change: (now) => ({ ...now, blocks: now.blocks.filter((one) => one.id !== block.id) }) },
      });
      continue;
    }
    const silent = blockInfo(block.kind).picture === "must" ? block.items.filter((item) => item.image && !item.title.trim()) : [];
    if (silent.length)
      add({
        id: `alt.${block.id}`,
        level: "look",
        part: `block.${block.id}`,
        field: `item.${silent[0].id}.title`,
        title: plural(silent.length, "{count} picture has no description", "{count} pictures have no description"),
        detail: t("People who cannot see it hear the description instead."),
      });
  }

  // Weight
  const files = assetsOf(config).map(({ asset, part }) => ({ name: asset.name, part, bytes: bytesOf(asset.dataUrl) }));
  const heavy = files.reduce((sum, file) => sum + file.bytes, 0);
  if (heavy > 2_500_000) {
    const [largest] = [...files].sort((a, b) => b.bytes - a.bytes);
    add({ id: "weight", level: "look", part: largest.part, title: t("The page is heavy for a phone"), detail: t("Its pictures come to {size}. The largest is {name} with {part}.", { size: size(heavy), name: largest.name || t("Picture"), part: size(largest.bytes) }) });
  } else if (files.length) add({ id: "weight", level: "good", part: files[0].part, title: t("The pictures are light enough"), detail: size(heavy) });

  const order: Level[] = ["stop", "look", "good"];
  return checks.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

/** The beginning of a long text, up to the end of a word where the language has spaces. */
const shorten = (text: string): string => {
  const letters = Array.from(text.replace(/\s+/g, " ").trim());
  if (letters.length <= 48) return letters.join("");
  const start = letters.slice(0, 46).join("");
  const words = start.replace(/\s+\S*$/, "");
  return `${words.length > 20 ? words : start.trimEnd()}…`;
};

/** The sample texts that visitors would read. Ordinary words such as "Days" or "Notify me" are fine as they are. */
export function visibleSamples(config: PageConfig, samples: Doc["samples"]): { place: string; text: string; part: string }[] {
  const { content, brand } = config;
  const list: { place: string; text: string; part: string }[] = [];
  const look = (place: string, text: string, part: string, on = true) => {
    if (on && samples[place] && text.trim()) list.push({ place, text, part });
  };
  look("brand.name", brand.name, "brand");
  // With somebody's own name in it, the sample headline is a real one.
  look("content.headline", content.headline, "intro", !!samples["brand.name"]);
  look("content.description", content.description, "intro");
  look("content.statusMessage", content.statusMessage, "status", content.showStatus);
  look("content.price", content.price, "price", content.showPrice);
  if (content.showHighlights) for (const one of content.highlights) look(`highlight.${one.id}`, one.text, "highlights");
  for (const block of config.blocks) {
    if (block.hidden) continue;
    look(`block.${block.id}.text`, block.text, `block.${block.id}`);
    for (const item of block.items) {
      for (const field of ["title", "text", "price"] as const) look(`item.${item.id}.${field}`, item[field], `block.${block.id}`);
    }
  }
  return list;
}
