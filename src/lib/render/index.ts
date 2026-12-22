import { locale, t } from "@/i18n";
import type { Asset, PageConfig } from "../types";
import { getPlatform, svgIcon, UI_ICONS } from "../icons";
import { googleFontsUrl } from "../fonts";
import { formatTarget, zonedToIso } from "../timezone";
import { buildCss, safeColor, seeded } from "./css";
import { PREVIEW_JS, runtimeJs } from "./runtime";

export interface RenderOptions {
  /** inline: single self-contained HTML. zip: HTML + separate css/js/assets. */
  target: "inline" | "zip";
  preview?: {
    /** Epoch (ms) the simulated clock starts at, or null for real time. */
    simulateFrom?: number | null;
    /** Show builder-only hints (e.g. form hidden because no endpoint). */
    notices?: boolean;
  };
}

export interface OutputFile {
  path: string;
  /** Either a data URL (binary assets) or plain text. */
  dataUrl?: string;
  text?: string;
}

export interface RenderResult {
  html: string;
  css: string;
  js: string;
  /** Extra files for the ZIP export (assets). Empty for inline output. */
  files: OutputFile[];
}

/* ------------------------------------------------------------------ utils */

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Allows http(s), mailto, tel, anchors and relative URLs; neutralises script URLs. */
export function safeUrl(raw: string): string {
  // Tabs and line breaks are dropped as a browser drops them: "java<tab>script:" is still a script URL.
  const url = (raw || "").replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|sms:)/i.test(url)) return url;
  // A bare email address is meant as an email link.
  if (/^[^\s@/:?#]+@[^\s@/:?#]+\.[^\s@/:?#]+$/.test(url)) return `mailto:${url}`;
  // example.com:8080/docs is a host with a port, not a scheme.
  if (/^[\w-]+(\.[\w-]+)+:\d+(\/|$|\?|#)/.test(url)) return `https://${url}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return "#";
  if (/^(#|\/|\.\/|\.\.\/|\?)/.test(url)) return url;
  // A bare file name (privacy.pdf, terms.php) is a file next to the page, not a domain.
  const file = /^[^/?#]+\.(html?|php|aspx?|jsp|pdf|txt|xml|json|csv|zip|png|jpe?g|gif|svg|webp|avif|ico|css|js|docx?|xlsx?|pptx?|mp[34]|webm)($|\?|#)/i;
  if (/^[\p{L}\p{N}_-]+(\.[\p{L}\p{N}_-]+)+(\/|$|\?|#)/u.test(url) && !file.test(url)) return `https://${url}`;
  return url;
}

export function isValidEndpoint(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "font/woff2": "woff2",
  "font/woff": "woff",
  "font/ttf": "ttf",
  "font/otf": "otf",
  "application/font-woff": "woff",
  "application/font-woff2": "woff2",
  "application/x-font-ttf": "ttf",
  "application/x-font-otf": "otf",
};

export function extFor(asset: Asset): string {
  const fromMime = EXT_BY_MIME[asset.mime?.toLowerCase()];
  if (fromMime) return fromMime;
  const m = /\.([a-z0-9]{2,5})$/i.exec(asset.name || "");
  return m ? m[1].toLowerCase() : "bin";
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "font"
  );
}

function fallbackFaviconSvg(config: PageConfig): string {
  // By code point: charAt(0) of "🚀 Rocket" is half a character, and encoding it threw and took the builder down.
  const letter = (Array.from((config.brand.name || "L").trim())[0] || "L").toUpperCase();
  const bg = safeColor(config.design.accentColor, "#111111");
  const fg = safeColor(config.design.accentTextColor, "#ffffff");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="36" font-weight="700" fill="${fg}">${esc(letter)}</text></svg>`;
}

/* --------------------------------------------------------------- sections */

interface Ctx {
  config: PageConfig;
  notices: boolean;
  logoUrl?: string;
  year: number;
}

function notice(ctx: Ctx, title: string, body: string): string {
  return ctx.notices ? `<div class="lp-notice" role="note"><strong>${esc(t(title))}</strong>${esc(t(body))}</div>` : "";
}

function brandHtml(ctx: Ctx): string {
  const { brand } = ctx.config;
  const logo = ctx.logoUrl
    ? `<img class="lp-logo" src="${esc(ctx.logoUrl)}" alt="${esc(brand.name ? t("{name} logo", { name: brand.name }) : t("Logo"))}">`
    : "";
  const name = brand.showName && brand.name ? `<span>${esc(brand.name)}</span>` : "";
  if (!logo && !name) return "";
  return `<a class="lp-brand" href="./" aria-label="${esc(brand.name || t("Home"))}">${logo}${name}</a>`;
}

function socialHtml(ctx: Ctx): string {
  const items = ctx.config.socials.filter((s) => s.url.trim());
  if (!items.length) return "";
  return `<nav class="lp-social" aria-label="${esc(t("Social media"))}">${items
    .map((s) => {
      const p = getPlatform(s.platform);
      const href = safeUrl(s.url);
      const external = /^https?:/i.test(href);
      return `<a href="${esc(href)}" aria-label="${esc(p.id === "email" || p.id === "website" ? t(p.label) : p.label)}" title="${esc(p.id === "email" || p.id === "website" ? t(p.label) : p.label)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${svgIcon(p.svg, 18)}</a>`;
    })
    .join("")}</nav>`;
}

function introHtml(ctx: Ctx): string {
  const c = ctx.config.content;
  const parts: string[] = [];
  if (c.eyebrow.trim()) parts.push(`<p class="lp-eyebrow"><span class="lp-dot" aria-hidden="true"></span>${esc(c.eyebrow)}</p>`);
  parts.push(`<h1 class="lp-headline">${esc(c.headline.trim() || ctx.config.brand.name || t("Coming soon")).replace(/\n/g, "<br>")}</h1>`);
  if (c.description.trim()) parts.push(`<p class="lp-desc">${esc(c.description).replace(/\n/g, "<br>")}</p>`);
  return `<div class="lp-intro">${parts.join("")}</div>`;
}

function statusHtml(ctx: Ctx): string {
  const c = ctx.config.content;
  if (!c.showStatus || !c.statusMessage.trim()) return "";
  const icon = UI_ICONS[c.statusLevel] ?? UI_ICONS.info;
  return `<div class="lp-status lp-level-${esc(c.statusLevel)}" role="status">${svgIcon(icon, 18)}<p>${esc(c.statusMessage.trim()).replace(/\n/g, "<br>")}</p></div>`;
}

function progressHtml(ctx: Ctx): string {
  const c = ctx.config.content;
  if (!c.showProgress) return "";
  const value = Math.max(0, Math.min(100, Math.round(c.progress)));
  return `<div class="lp-progress"><div class="lp-progress-head"><span>${esc(c.progressLabel || t("Progress"))}</span><strong>${value}%</strong></div><div class="lp-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="${esc(c.progressLabel || t("Progress"))}"><div class="lp-progress-bar" style="width:${value}%"></div></div></div>`;
}

function priceHtml(ctx: Ctx): string {
  const c = ctx.config.content;
  if (!c.showPrice || !c.price.trim()) return "";
  return `<div class="lp-price"><span class="lp-price-value">${esc(c.price)}</span>${c.priceNote.trim() ? `<span class="lp-price-note">${esc(c.priceNote)}</span>` : ""}</div>`;
}

function highlightsHtml(ctx: Ctx): string {
  const c = ctx.config.content;
  const items = c.highlights.filter((h) => h.text.trim());
  if (!c.showHighlights || !items.length) return "";
  return `<ul class="lp-highlights">${items.map((h) => `<li>${svgIcon(UI_ICONS.check, 14)}<span>${esc(h.text)}</span></li>`).join("")}</ul>`;
}

function buttonsHtml(ctx: Ctx): string {
  const items = ctx.config.buttons.filter((b) => b.label.trim());
  if (!items.length) return "";
  return `<div class="lp-buttons">${items
    .map((b) => {
      const href = safeUrl(b.url);
      const target = b.newTab ? ' target="_blank" rel="noopener noreferrer"' : "";
      const arrow = b.style === "primary" ? svgIcon(UI_ICONS.arrow, 16) : "";
      return `<a class="lp-btn lp-btn-${esc(b.style)}" href="${esc(href)}"${target}>${esc(b.label)}${arrow}</a>`;
    })
    .join("")}</div>`;
}

function contactHtml(ctx: Ctx): string {
  const c = ctx.config.contact;
  if (!c.show) return "";
  const items: string[] = [];
  if (c.email.trim()) items.push(`<li><a href="mailto:${esc(c.email.trim())}">${svgIcon(UI_ICONS.mail, 16)}${esc(c.email.trim())}</a></li>`);
  if (c.phone.trim()) items.push(`<li><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${svgIcon(UI_ICONS.phone, 16)}${esc(c.phone.trim())}</a></li>`);
  if (c.address.trim()) items.push(`<li>${svgIcon(UI_ICONS.pin, 16)}<span>${esc(c.address.trim())}</span></li>`);
  if (!items.length) return "";
  return `<ul class="lp-contact" aria-label="${esc(t("Contact information"))}">${items.join("")}</ul>`;
}

function countdownHtml(ctx: Ctx): string {
  const cd = ctx.config.countdown;
  if (!cd.enabled) return "";
  const iso = zonedToIso(cd.target, cd.timezone);
  if (!iso) return notice(ctx, "Countdown hidden", "Set a valid target date and time in the Countdown settings.");
  const u = cd.units;
  const unit = (key: string, label: string) =>
    `<div class="lp-cd-unit"><span class="lp-cd-num" data-unit="${key}">00</span><span class="lp-cd-cap">${esc(label)}</span></div>`;
  const units = [unit("days", u.days), unit("hours", u.hours), unit("minutes", u.minutes)];
  if (cd.showSeconds) units.push(unit("seconds", u.seconds));
  const date = cd.showDate ? `<p class="lp-cd-date">${esc(formatTarget(cd.target, cd.timezone, ctx.config.seo.lang || locale()))}</p>` : "";
  const style = ctx.config.design.countdownStyle;
  // With no usable redirect address the page shows the expiry message instead of freezing at 00.
  const redirect = cd.onExpire === "redirect" ? safeUrl(cd.redirectUrl) : "";
  return `<section class="lp-countdown lp-cd-${esc(style)}" data-lp-countdown data-target="${esc(iso)}" data-expire="${esc(cd.onExpire)}" data-redirect="${esc(redirect === "#" ? "" : redirect)}" aria-label="${esc(cd.label || t("Countdown timer"))}">${
    cd.label.trim() ? `<p class="lp-cd-label">${esc(cd.label)}</p>` : ""
  }<div class="lp-cd-units" role="timer">${units.join("")}</div>${date}<p class="lp-cd-expired" role="status" hidden>${esc(cd.expiredMessage || t("The wait is over!"))}</p></section>`;
}

function formHtml(ctx: Ctx): string {
  const f = ctx.config.form;
  if (!f.enabled) return "";
  const endpoint = f.endpoint.trim();
  if (!endpoint || !isValidEndpoint(endpoint)) {
    const email = ctx.config.contact.email.trim();
    if (f.fallback === "mailto" && email) {
      const subject = encodeURIComponent(`${f.buttonLabel || t("Sign up")} — ${ctx.config.brand.name}`);
      return `<div class="lp-form"><a class="lp-btn lp-btn-primary" href="mailto:${esc(email)}?subject=${subject}">${esc(f.buttonLabel || t("Contact us"))}</a><p class="lp-form-note">${esc(t("Opens your email app to contact {email}.", { email }))}</p></div>`;
    }
    return notice(
      ctx,
      endpoint ? "Signup form hidden — invalid endpoint" : "Signup form hidden — no endpoint",
      endpoint
        ? "The form endpoint must be a full http(s) URL. Until it is fixed the exported page will not show the form."
        : "Add a form endpoint (Formspree, Getform, Basin, your own API…) in Signup form settings. Without one, the exported page will not show a form, so no signups are silently lost.",
    );
  }
  const nameInput = f.includeName
    ? `<label class="lp-sr" for="lp-name">${esc(t("Name"))}</label><input class="lp-input" id="lp-name" dir="auto" name="${esc(f.nameField || "name")}" type="text" placeholder="${esc(t("Your name"))}" autocomplete="name">`
    : "";
  return `<form class="lp-form" action="${esc(endpoint)}" method="POST" data-lp-form data-mode="${esc(f.submitMode)}" data-encoding="${esc(f.encoding)}" data-success="${esc(f.successMessage)}" data-error="${esc(f.errorMessage)}" novalidate>
<div class="lp-form-row">${nameInput}<label class="lp-sr" for="lp-email">${esc(t("Email address"))}</label><input class="lp-input" id="lp-email" dir="auto" name="${esc(f.emailField || "email")}" type="email" required placeholder="${esc(f.placeholder)}" autocomplete="email"><button class="lp-btn lp-btn-primary" type="submit">${esc(f.buttonLabel || t("Subscribe"))}</button></div>
<input class="lp-hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="lp-form-msg" role="status" aria-live="polite"></p>${f.privacyNote.trim() ? `<p class="lp-form-note">${esc(f.privacyNote)}</p>` : ""}
</form>`;
}

function footerHtml(ctx: Ctx): string {
  const f = ctx.config.footer;
  const socials = ctx.config.socialPlacement === "footer" ? socialHtml(ctx) : "";
  if (!f.enabled && !socials) return "";
  const text = f.enabled
    ? esc(f.text).replace(/\{year\}/g, `<span data-lp-year>${ctx.year}</span>`)
    : "";
  const links = f.enabled
    ? f.links
        .filter((l) => l.label.trim())
        .map((l) => `<a href="${esc(safeUrl(l.url))}">${esc(l.label)}</a>`)
        .join("")
    : "";
  const credit = f.enabled && f.showCredit ? `<p class="lp-credit">${esc(t("Made with LaunchPage"))}</p>` : "";
  return `<footer class="lp-footer">${text ? `<p>${text}</p>` : ""}${links ? `<nav aria-label="${esc(t("Footer"))}">${links}</nav>` : ""}${socials}${credit}</footer>`;
}

function backgroundHtml(config: PageConfig, hasImage: boolean): string {
  const d = config.design;
  let anim = "";
  switch (d.animation) {
    case "aurora":
      anim = `<div class="lp-anim lp-aurora"><span></span><span></span><span></span></div>`;
      break;
    case "gradient":
      anim = `<div class="lp-anim lp-gradient-shift"></div>`;
      break;
    case "grid":
      anim = `<div class="lp-anim lp-grid"><div class="lp-grid-glow"></div><div class="lp-grid-plane"></div></div>`;
      break;
    case "stars":
      anim = `<div class="lp-anim lp-stars"><i></i><i></i><i></i></div>`;
      break;
    case "bubbles": {
      const rand = seeded(42);
      const speed = Math.max(0.2, Math.min(3, d.animSpeed || 1));
      const bubbles = Array.from({ length: 14 }, (_, i) => {
        const size = Math.round(24 + rand() * 110);
        const duration = (14 + rand() * 16) / speed;
        const x = Math.round(rand() * 100);
        const delay = -Math.round(rand() * duration * 10) / 10;
        const color = i % 2 ? "var(--lp-c1)" : "var(--lp-c2)";
        return `<span style="--x:${x}%;--s:${size}px;--d:${duration.toFixed(1)}s;--delay:${delay}s;--c:${color}"></span>`;
      }).join("");
      anim = `<div class="lp-anim lp-bubbles">${bubbles}</div>`;
      break;
    }
    case "waves":
      anim = `<div class="lp-anim lp-waves"><div></div><div></div><div></div></div>`;
      break;
  }
  const image = hasImage ? `<div class="lp-bg-image"></div><div class="lp-bg-overlay"></div>` : "";
  return `<div class="lp-bg" aria-hidden="true"><div class="lp-bg-base"></div>${image}${anim}</div>`;
}

/* ------------------------------------------------------------------ render */

export function pageDirection(language: string) {
  return /^(ar|ur|fa|he|ps|sd|dv|yi|ckb)(?:-|$)/i.test(language || locale()) ? "rtl" : "ltr";
}

export function renderSite(config: PageConfig, options: RenderOptions): RenderResult {
  const inline = options.target === "inline";
  const files: OutputFile[] = [];
  const d = config.design;

  const assetUrl = (asset: Asset, path: string, fromCss = false) => {
    if (inline) return asset.dataUrl;
    files.push({ path, dataUrl: asset.dataUrl });
    return fromCss ? `../../${path}` : path;
  };

  const logoUrl = config.brand.logo ? assetUrl(config.brand.logo, `assets/images/logo.${extFor(config.brand.logo)}`) : undefined;
  const bgImage = d.background.kind === "image" ? d.background.image : null;
  const backgroundUrl = bgImage ? assetUrl(bgImage, `assets/images/background.${extFor(bgImage)}`, true) : undefined;

  const usedFontIds = new Set([d.headingFont, d.bodyFont]);
  const fontUrls: Record<string, string> = {};
  const usedNames = new Set<string>();
  for (const font of d.customFonts) {
    if (!usedFontIds.has(`custom:${font.id}`)) continue;
    let name = slug(font.family);
    while (usedNames.has(name)) name += "-1";
    usedNames.add(name);
    fontUrls[font.id] = assetUrl(font, `assets/fonts/${name}.${extFor(font)}`, true);
  }

  let faviconHref: string;
  let faviconType: string;
  if (config.seo.favicon) {
    faviconHref = assetUrl(config.seo.favicon, `favicon.${extFor(config.seo.favicon)}`);
    faviconType = config.seo.favicon.mime || "image/png";
  } else {
    const svg = fallbackFaviconSvg(config);
    faviconType = "image/svg+xml";
    if (inline) {
      faviconHref = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    } else {
      files.push({ path: "favicon.svg", text: svg });
      faviconHref = "favicon.svg";
    }
  }

  const css = buildCss(config, { background: backgroundUrl, fonts: fontUrls });
  const js = runtimeJs();

  const ctx: Ctx = {
    config,
    notices: !!options.preview?.notices,
    logoUrl,
    year: new Date().getFullYear(),
  };

  const layout = d.layout;
  const align = layout === "left" || layout === "split" ? "left" : "center";
  const headerSocial = config.socialPlacement === "header" ? socialHtml(ctx) : "";
  const brand = brandHtml(ctx);
  const header =
    brand || headerSocial
      ? `<header class="lp-header${headerSocial ? "" : " lp-header-solo"}">${brand}${headerSocial}</header>`
      : "";
  const contentSocial = config.socialPlacement === "content" ? socialHtml(ctx) : "";

  const blocks = {
    intro: introHtml(ctx),
    status: statusHtml(ctx),
    progress: progressHtml(ctx),
    price: priceHtml(ctx),
    countdown: countdownHtml(ctx),
    form: formHtml(ctx),
    highlights: highlightsHtml(ctx),
    buttons: buttonsHtml(ctx),
    contact: contactHtml(ctx),
    social: contentSocial,
  };
  const join = (keys: (keyof typeof blocks)[]) => keys.map((k) => blocks[k]).filter(Boolean).join("\n");

  let main: string;
  const asideContent = join(["countdown", "form"]);
  if (layout === "split" && asideContent) {
    main = `<div class="lp-container lp-split"><div class="lp-stack lp-reveal">${join(["intro", "status", "progress", "price", "highlights", "buttons", "contact", "social"])}</div><div class="lp-aside lp-panel lp-stack">${asideContent}</div></div>`;
  } else {
    const stack = join(["intro", "status", "price", "countdown", "progress", "form", "highlights", "buttons", "contact", "social"]);
    main =
      layout === "card"
        ? `<div class="lp-container"><div class="lp-panel lp-stack lp-reveal">${stack}</div></div>`
        : `<div class="lp-container"><div class="lp-stack lp-reveal">${stack}</div></div>`;
  }

  const seo = config.seo;
  const title = seo.title.trim() || config.brand.name || t("Coming soon");
  const description = seo.description.trim() || config.content.description.trim();
  const siteUrl = seo.siteUrl.trim() && isValidEndpoint(seo.siteUrl.trim()) ? seo.siteUrl.trim() : "";
  const fontsHref = googleFontsUrl([d.headingFont, d.bodyFont]);

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(title)}</title>`,
    description ? `<meta name="description" content="${esc(description)}">` : "",
    seo.noindex ? `<meta name="robots" content="noindex, nofollow">` : "",
    `<meta name="theme-color" content="${esc(safeColor(seo.themeColor, safeColor(d.accentColor, "#111111")))}">`,
    siteUrl ? `<link rel="canonical" href="${esc(siteUrl)}">` : "",
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    description ? `<meta property="og:description" content="${esc(description)}">` : "",
    siteUrl ? `<meta property="og:url" content="${esc(siteUrl)}">` : "",
    config.brand.name ? `<meta property="og:site_name" content="${esc(config.brand.name)}">` : "",
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    description ? `<meta name="twitter:description" content="${esc(description)}">` : "",
    `<link rel="icon" href="${esc(faviconHref)}" type="${esc(faviconType)}">`,
    fontsHref
      ? `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n${
          options.preview
            ? // Builder preview: never block first paint on the font request.
              `<link rel="stylesheet" href="${esc(fontsHref)}" media="print" onload="this.media='all'">`
            : `<link rel="stylesheet" href="${esc(fontsHref)}">`
        }`
      : "",
    inline ? `<style>\n${css.replace(/<\/style/gi, "\\3c /style")}\n</style>` : `<link rel="stylesheet" href="assets/css/styles.css">`,
    seo.customHead.trim() ? `<!-- Custom head code -->\n${seo.customHead.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const previewScripts = options.preview
    ? `<script>window.__LP_PREVIEW__=true;${
        options.preview.simulateFrom ? `window.__LP_SIM__={start:${Math.round(options.preview.simulateFrom)}};` : ""
      }</script>\n<script>${PREVIEW_JS}</script>\n`
    : "";
  const script = inline ? `<script>\n${js}\n</script>` : `<script src="assets/js/main.js" defer></script>`;

  const html = `<!DOCTYPE html>
<!-- ${esc(t("Made with LaunchPage"))} -->
<html lang="${esc(seo.lang || locale())}" dir="${pageDirection(seo.lang)}">
<head>
${head}
</head>
<body>
${backgroundHtml(config, !!backgroundUrl)}
<div class="lp-page lp-align-${align} lp-layout-${esc(layout)}">
${header}
<main class="lp-main">
${main}
</main>
${footerHtml(ctx)}
</div>
${previewScripts}${script}
</body>
</html>
`;

  return { html, css, js, files };
}
