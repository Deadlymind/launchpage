// The parts of the first screen, from the name to the footer.
import { locale, t } from "@/i18n";
import { getPlatform } from "../icons";
import { formatTarget, zonedToEpoch, zonedToIso } from "../timezone";
import type { PageConfig, PartId } from "../types";
import { type Context, esc, heading, icon, icons, link, mark, newTab, notice, words } from "./context";
import { bound, type Fitted } from "./fit";
import { isValidEndpoint, safeUrl } from "./urls";

export function brandHtml(ctx: Context): string {
  const { brand } = ctx.config;
  const logo = brand.logo ? `<img class="lp-logo" src="${esc(ctx.file(brand.logo, "logo"))}" alt="${esc(brand.name ? t("{name} logo", { name: brand.name }) : t("Logo"))}">` : "";
  const name = brand.showName && brand.name.trim() ? `<span data-name${words(ctx, "brand.name")}>${esc(brand.name)}</span>` : "";
  return logo || name ? link(ctx, "./", logo + name, "lp-brand", `${mark(ctx, "brand")}${name ? "" : ` aria-label="${esc(brand.name || t("Home"))}"`}`) : "";
}

export function socialHtml(ctx: Context): string {
  const items = ctx.config.socials.filter((one) => one.url.trim());
  if (!items.length) return "";
  ctx.parts.add("social");
  const links = items.map((one) => {
    const platform = getPlatform(one.platform);
    const label = esc(platform.id === "email" || platform.id === "website" ? t(platform.label) : platform.label);
    const away = /^https?:/i.test(safeUrl(one.url));
    return link(ctx, one.url, icon(platform.svg, 20), "", ` aria-label="${label}" title="${label}"${away ? newTab : ""}`);
  });
  return `<nav class="lp-social"${mark(ctx, "social")} aria-label="${esc(t("Social media"))}">${links.join("")}</nav>`;
}

const breaks = { wide: '<br class="lp-w">', narrow: '<br class="lp-n">', both: "<br>" };
/** The headline with the line breaks that let it fill the page. */
export const fittedHtml = (fitted: Fitted): string => fitted.words.map((word, at) => `${at ? word.glue : ""}${word.cut ? breaks[word.cut] : ""}${esc(word.text)}`).join("");

/** The headline as it runs on by itself. */
export const flowingHtml = (text: string): string => esc(bound(text)).replace(/\n/g, "<br>");

export const headlineOf = (config: PageConfig): string => config.content.headline.trim() || config.brand.name.trim() || t("Coming soon");

export function labelHtml(ctx: Context): string {
  const { eyebrow } = ctx.config.content;
  if (!eyebrow.trim()) return "";
  ctx.parts.add("label");
  return `<p class="lp-label"${mark(ctx, "intro")}${words(ctx, "content.eyebrow")}>${esc(eyebrow)}</p>`;
}

export function headlineHtml(ctx: Context): string {
  const text = headlineOf(ctx.config);
  const inside = ctx.fitted ? fittedHtml(ctx.fitted) : flowingHtml(text);
  const title = heading(ctx, 1, "lp-headline", inside, `${ctx.fitted ? "" : mark(ctx, "intro")}${words(ctx, "content.headline")}${ctx.mode === "edit" ? ` data-raw="${esc(text)}"` : ""}`);
  return ctx.fitted ? `<div class="lp-fit"${mark(ctx, "intro")}>${title}</div>` : title;
}

export function descriptionHtml(ctx: Context): string {
  const { description } = ctx.config.content;
  if (!description.trim()) return "";
  ctx.parts.add("desc");
  return `<p class="lp-desc"${mark(ctx, "intro")}${words(ctx, "content.description")}>${esc(description).replace(/\n/g, "<br>")}</p>`;
}

function statusHtml(ctx: Context): string {
  const { showStatus, statusMessage, statusLevel } = ctx.config.content;
  if (!showStatus || !statusMessage.trim()) return "";
  ctx.parts.add("status");
  return `<div class="lp-status" role="status"${mark(ctx, "status")}>${icon(icons[statusLevel] ?? icons.info, 20)}<p${words(ctx, "content.statusMessage")}>${esc(statusMessage.trim()).replace(/\n/g, "<br>")}</p></div>`;
}

function progressHtml(ctx: Context): string {
  const { showProgress, progress, progressLabel } = ctx.config.content;
  if (!showProgress) return "";
  ctx.parts.add("progress");
  const value = Math.max(0, Math.min(100, Math.round(progress)));
  const label = progressLabel.trim() || t("Progress");
  return `<div class="lp-progress"${mark(ctx, "progress")}><div class="lp-progress-head"><span${words(ctx, "content.progressLabel")}>${esc(label)}</span><strong>${value}%</strong></div><div class="lp-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="${esc(label)}"><div class="lp-progress-bar" style="width:${value}%"></div></div></div>`;
}

function priceHtml(ctx: Context): string {
  const { showPrice, price, priceNote } = ctx.config.content;
  if (!showPrice || !price.trim()) return "";
  ctx.parts.add("price");
  return `<div class="lp-price"${mark(ctx, "price")}><span class="lp-price-value"${words(ctx, "content.price")}>${esc(price)}</span>${priceNote.trim() ? `<span class="lp-price-note"${words(ctx, "content.priceNote")}>${esc(priceNote)}</span>` : ""}</div>`;
}

function highlightsHtml(ctx: Context): string {
  const items = ctx.config.content.highlights.filter((one) => one.text.trim());
  if (!ctx.config.content.showHighlights || !items.length) return "";
  ctx.parts.add("highlights");
  return `<ul class="lp-highlights"${mark(ctx, "highlights")}>${items.map((one) => `<li>${icon(icons.check, 18)}<span${words(ctx, `highlight.${one.id}`)}>${esc(one.text)}</span></li>`).join("")}</ul>`;
}

function buttonsHtml(ctx: Context): string {
  const items = ctx.config.buttons.filter((one) => one.label.trim());
  if (!items.length) return "";
  ctx.parts.add("buttons").add("button");
  return `<div class="lp-buttons"${mark(ctx, "buttons")}>${items.map((one) => link(ctx, one.url, `<span${words(ctx, `button.${one.id}`)}>${esc(one.label)}</span>`, `lp-btn lp-btn-${one.style}`, one.newTab ? newTab : "")).join("")}</div>`;
}

function contactHtml(ctx: Context): string {
  const { show, email, phone, address } = ctx.config.contact;
  if (!show) return "";
  const items = [
    email.trim() && link(ctx, `mailto:${email.trim()}`, `${icon(icons.mail, 18)}${esc(email.trim())}`),
    phone.trim() && link(ctx, `tel:${phone.replace(/[^\d+]/g, "")}`, `${icon(icons.phone, 18)}${esc(phone.trim())}`),
    address.trim() && `${icon(icons.pin, 18)}<span>${esc(address.trim()).replace(/\n/g, "<br>")}</span>`,
  ].filter(Boolean);
  if (!items.length) return "";
  ctx.parts.add("contact");
  return `<ul class="lp-contact"${mark(ctx, "contact")} aria-label="${esc(t("Contact information"))}">${items.map((one) => `<li>${one}</li>`).join("")}</ul>`;
}

/** What a countdown shows at a moment, in the order days, hours, minutes, seconds. */
export function remaining(target: number, now: number, seconds: boolean): [string, string, string, string] {
  let total = Math.max(0, Math.floor((target - now) / 1000));
  // Without seconds the last minute reads 1, not 0.
  if (!seconds) total = Math.ceil(total / 60) * 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return [pad(Math.floor(total / 86_400)), pad(Math.floor((total % 86_400) / 3600)), pad(Math.floor((total % 3600) / 60)), pad(total % 60)];
}

function countdownHtml(ctx: Context): string {
  const { countdown, seo, design } = ctx.config;
  if (!countdown.enabled) return "";
  const iso = zonedToIso(countdown.target, countdown.timezone);
  if (!iso) return notice(ctx, "Countdown hidden", "Set a valid target date and time in the Countdown settings.");
  ctx.parts.add("countdown");
  const numbers = remaining(zonedToEpoch(countdown.target, countdown.timezone), ctx.now, countdown.showSeconds);
  const units = (["days", "hours", "minutes", "seconds"] as const)
    .filter((unit) => unit !== "seconds" || countdown.showSeconds)
    .map((unit, at) => `<div class="lp-cd-unit"><span class="lp-cd-num" data-unit="${unit}">${numbers[at]}</span><span class="lp-cd-cap"${words(ctx, `units.${unit}`)}>${esc(countdown.units[unit])}</span></div>`)
    .join("");
  const date = countdown.showDate ? `<p class="lp-cd-date" data-date><time datetime="${esc(iso)}">${esc(formatTarget(countdown.target, countdown.timezone, seo.lang || locale()))}</time></p>` : "";
  // With no usable address to go to, the page shows the message instead of freezing at 00.
  const redirect = countdown.onExpire === "redirect" ? safeUrl(countdown.redirectUrl) : "";
  const label = countdown.label.trim() ? `<p class="lp-cd-label"${words(ctx, "countdown.label")}>${esc(countdown.label)}</p>` : "";
  return `<section class="lp-countdown lp-cd-${design.countdownStyle}"${mark(ctx, "countdown")} data-lp-countdown data-target="${esc(iso)}" data-expire="${countdown.onExpire}" data-redirect="${esc(redirect === "#" ? "" : redirect)}" aria-label="${esc(countdown.label.trim() || t("Countdown timer"))}">${label}<div class="lp-cd-units" role="timer">${units}</div>${date}<p class="lp-cd-expired" role="status" hidden>${esc(countdown.expiredMessage.trim() || t("The wait is over!"))}</p></section>`;
}

/** What becomes of the signup form: it needs an address to send to. */
export function formState(config: PageConfig): "off" | "ready" | "mail" | "missing" | "invalid" {
  const { form, contact } = config;
  if (!form.enabled) return "off";
  if (isValidEndpoint(form.endpoint)) return "ready";
  if (form.fallback === "mailto" && contact.email.trim()) return "mail";
  return form.endpoint.trim() ? "invalid" : "missing";
}

function formHtml(ctx: Context): string {
  const { config } = ctx;
  const { form, contact, brand } = config;
  const state = formState(config);
  if (state === "off") return "";
  if (state === "mail") {
    ctx.parts.add("form").add("button");
    const email = contact.email.trim();
    const label = form.buttonLabel.trim() || t("Contact us");
    return `<div class="lp-form"${mark(ctx, "form")}>${link(ctx, `mailto:${email}?subject=${encodeURIComponent(`${label}: ${brand.name}`)}`, `<span${words(ctx, "form.buttonLabel")}>${esc(label)}</span>`, "lp-btn lp-btn-primary")}<p class="lp-form-note">${esc(t("Opens your email app to contact {email}.", { email }))}</p></div>`;
  }
  if (state !== "ready" && ctx.mode === "page") return "";
  ctx.parts.add("form").add("button");
  const send = form.buttonLabel.trim() || t("Subscribe");
  const note = form.privacyNote.trim() ? `<p class="lp-form-note"${words(ctx, "form.privacyNote")}>${esc(form.privacyNote)}</p>` : "";
  const placeholder = form.placeholder.trim() || "you@example.com";
  if (ctx.mode === "still") {
    const name = form.includeName ? `<span class="lp-input">${esc(t("Your name"))}</span>` : "";
    return `<div class="lp-form"><div class="lp-form-row">${name}<span class="lp-input">${esc(placeholder)}</span><span class="lp-btn lp-btn-primary">${esc(send)}</span></div>${note}</div>`;
  }
  const name = form.includeName
    ? `<label class="lp-sr" for="lp-name">${esc(t("Name"))}</label><input class="lp-input" id="lp-name" dir="auto" name="${esc(form.nameField.trim() || "name")}" type="text" placeholder="${esc(t("Your name"))}" autocomplete="name">`
    : "";
  const version = config.headlines.length ? `<input type="hidden" name="version" value="${config.headline.toUpperCase()}">` : "";
  const hint =
    state === "ready"
      ? ""
      : notice(
          ctx,
          state === "invalid" ? "This form has no valid address yet" : "This form has no address yet",
          "Tell it where signups should go, under Signup form. Until then it is left out of the page you download, so that nobody’s signup gets lost.",
        );
  return `<form class="lp-form"${mark(ctx, "form")} action="${esc(state === "ready" ? form.endpoint.trim() : "")}" method="post" data-lp-form data-mode="${form.submitMode}" data-encoding="${form.encoding}" data-success="${esc(form.successMessage)}" data-error="${esc(form.errorMessage)}" novalidate>
<div class="lp-form-row">${name}<label class="lp-sr" for="lp-email">${esc(t("Email address"))}</label><input class="lp-input" id="lp-email" dir="auto" name="${esc(form.emailField.trim() || "email")}" type="email" required placeholder="${esc(placeholder)}" autocomplete="email"><button class="lp-btn lp-btn-primary" type="submit"><span${words(ctx, "form.buttonLabel")}>${esc(send)}</span></button></div>
<input class="lp-hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">${version}
<p class="lp-form-msg" role="status" aria-live="polite"></p>${note}${hint}
</form>`;
}

export function footerHtml(ctx: Context): string {
  const { footer, socialPlacement } = ctx.config;
  const socials = socialPlacement === "footer" ? socialHtml(ctx) : "";
  if (!footer.enabled && !socials) return "";
  const year = new Date(ctx.now).getFullYear();
  const text = footer.enabled ? esc(footer.text).replace(/\{year\}/g, `<span data-lp-year>${year}</span>`) : "";
  const links = footer.enabled
    ? footer.links
        .filter((one) => one.label.trim())
        .map((one) => link(ctx, one.url, esc(one.label)))
        .join("")
    : "";
  const credit = footer.enabled && footer.showCredit ? `<p>${esc(t("Made with LaunchPage"))}</p>` : "";
  if (!text && !links && !credit && !socials) return "";
  ctx.parts.add("footer");
  return `<footer class="lp-footer"${mark(ctx, "footer")}>${text ? `<p data-footer>${text}</p>` : ""}${links ? `<nav aria-label="${esc(t("Footer"))}">${links}</nav>` : ""}${socials}${credit}</footer>`;
}

/** Every part by its id, drawn in the order it is asked for. The introduction is put together by the layout. */
export const drawPart: Record<Exclude<PartId, "intro">, (ctx: Context) => string> = {
  status: statusHtml,
  price: priceHtml,
  countdown: countdownHtml,
  progress: progressHtml,
  form: formHtml,
  highlights: highlightsHtml,
  buttons: buttonsHtml,
  contact: contactHtml,
  social: (ctx) => (ctx.config.socialPlacement === "content" ? socialHtml(ctx) : ""),
};
