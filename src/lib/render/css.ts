// The stylesheet of a page. It holds the rules for the parts this page has and
// for nothing else, so that a small page is a small file.
import { locale } from "@/i18n";
import { rgba, safeColor, luminance, hexToRgb } from "../colour";
import { CUSTOM_FONT_PREFIX, getFont, headingWeight, onlyBold } from "../fonts";
import type { BlockKind, PageConfig } from "../types";
import { backgroundCss, groundOf } from "./backdrops";
import type { Fitted } from "./fit";
import { headlineOf } from "./parts";

export function fontStack(id: string, config: PageConfig): string {
  const own = config.design.customFonts.find((one) => CUSTOM_FONT_PREFIX + one.id === id);
  const stack = own ? `"${own.family.replace(/["\\]/g, "")}", system-ui, sans-serif` : getFont(id).stack;
  // For the letters that a typeface lacks: what a device takes for Arabic by itself is often too thin beside the others.
  const arabic = /^(ar|ckb|fa|ps|sd|ur)(?:-|$)/i.test(config.seo.lang || locale()) || /[\u0600-\u06ff\u0750-\u077f]/.test(config.brand.name + headlineOf(config));
  return arabic ? stack.replace(/^("[^"]*"|[^,]*), /, '$1, "Noto Sans Arabic", Tahoma, Arial, ') : stack;
}

const sizes = {
  sm: "clamp(1.9rem,4.2vw,2.75rem)",
  md: "clamp(2.2rem,5.2vw,3.7rem)",
  lg: "clamp(2.6rem,min(6.8vw,10.5vh),5rem)",
  xl: "clamp(3rem,min(9vw,12.4vh),7.25rem)",
};

/** Letters that are joined or carry signs above and below, as in Arabic, Hindi and Thai. The words decide, not the language of the page: a Latin name looks the same everywhere. */
const tall = /[\u0600-\u109f\u1780-\u17ff\ufb50-\ufdff\ufe70-\ufefc]/;
/** Height of a line, with room for those signs. A Vietnamese letter can carry two, one above the other. */
const airy = (text: string, height: number): number => (tall.test(text) ? 1.3 : Math.max(height, /[\u1ea0-\u1ef9]/.test(text) ? 1.12 : 0));
/** Space between the letters in em. Joined letters stand as they are. */
const spaced = (text: string, space: number): string => `letter-spacing:${tall.test(text) ? 0 : space}em`;

/** Letters of large headings stand closer together. In em, by kind of typeface. */
export function tracking(config: PageConfig, text = headlineOf(config)): number {
  const id = config.design.headingFont;
  if (id === "bebas-neue" || tall.test(text)) return 0;
  const { category } = getFont(id);
  const base = id.startsWith(CUSTOM_FONT_PREFIX) ? -0.02 : { sans: -0.042, display: -0.035, serif: -0.022, mono: -0.055 }[category];
  return config.design.headingUppercase ? base / 2 : base;
}

/** Height of a line of the headline: as on a poster, or in the usual size, where it can be a whole sentence. */
export function leading(config: PageConfig, usual = false): number {
  const { headingFont, headingUppercase } = config.design;
  return airy(headlineOf(config), usual ? 1.02 : headingUppercase || headingFont === "bebas-neue" ? 0.86 : getFont(headingFont).category === "serif" ? 0.92 : 0.9);
}

/** What the markup knows and the stylesheet needs. */
export interface Used {
  /** Parts and features that are on the page, such as "countdown" or "form". */
  parts: ReadonlySet<string>;
  blocks: ReadonlySet<BlockKind>;
  fitted: Fitted | null;
  /** The widest word of the headline, of the price and of the prices in a section, each in em of its own size. */
  word: number;
  price: number;
  plan: number;
  /** The width in pixels that the fields and the button of the form need to stand side by side. */
  formRow: number;
  /** Of the countdown: how many numbers, and in em how wide the widest is, the longest word under them, and all these words together. */
  count: { units: number; number: number; caption: number; captions: number };
  photo?: string;
  fontFaces: string;
  notices: boolean;
}

/** Colour of the bar beside a status message. */
const levels = { info: "#2f6bff", warning: "#f2a100", success: "#159e54", progress: "var(--lp-accent)" };

export function buildCss(config: PageConfig, used: Used): string {
  const { design, brand, content } = config;
  const has = (...parts: string[]) => parts.some((part) => used.parts.has(part));
  const text = safeColor(design.textColor, "#111111");
  const accent = safeColor(design.accentColor, "#111111");
  const surface = safeColor(design.surfaceColor, "#ffffff");
  const ground = groundOf(design);
  const radius = Math.max(0, Math.min(40, Number(design.radius) || 0));
  const see = Math.max(0, Math.min(100, design.surfaceOpacity)) / 100;
  const glass = design.surfaceStyle === "glass";
  const panel = design.surfaceStyle === "none" ? "transparent" : rgba(surface, design.surfaceStyle === "solid" ? Math.max(see, 0.6) : see);
  const pill = radius >= 24;
  const control = pill ? 999 : Math.round(radius * 0.75);
  const { layout } = design;
  const { fitted } = used;
  // With sections below it, the frame is around the first screen: a poster of its own.
  const framed = used.blocks.size ? ".lp-first" : ".lp-page";
  const headlineSize = sizes[design.headlineScale === "fit" ? "xl" : design.headlineScale] ?? sizes.lg;

  const sections: (string | false | null)[] = [
    used.fontFaces,
    `:root{
--lp-ground:${ground};
--lp-text:${text};
--lp-muted:${safeColor(design.mutedColor, "#666666")};
--lp-accent:${accent};
--lp-on-accent:${safeColor(design.accentTextColor, "#ffffff")};
--lp-line:${rgba(text, 0.24)};
--lp-rule:${glass ? rgba(text, 0.62) : text};
--lp-soft:${rgba(text, 0.07)};
--lp-panel:${panel};
--lp-panel-line:${design.surfaceStyle === "none" ? "transparent" : design.surfaceStyle === "outline" ? "var(--lp-rule)" : rgba(text, glass ? 0.2 : 0.12)};
--lp-field:${design.surfaceStyle === "solid" ? panel : glass ? panel : "transparent"};
--lp-c1:${safeColor(design.animColor1, accent)};
--lp-c2:${safeColor(design.animColor2, accent)};
--lp-r:${radius}px;
--lp-r-small:${control}px;
--lp-edge:clamp(20px,5vw,72px);
--lp-heading:${fontStack(design.headingFont, config)};
--lp-body:${fontStack(design.bodyFont, config)};
--lp-weight:${headingWeight(design)};
color-scheme:${luminance(hexToRgb(ground)) < 0.2 ? "dark" : "light"}
}`,
    `*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.lp-body{min-height:100vh;font:400 1.0625rem/1.55 var(--lp-body);color:var(--lp-text);background-color:var(--lp-ground);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;overflow-x:hidden;overflow-wrap:break-word${onlyBold(design.headingFont) ? ";font-synthesis:none" : ""}}
img,svg{display:block;max-width:100%}
a{color:inherit}
ul{list-style:none}
:focus-visible{outline:3px solid var(--lp-text);outline-offset:3px}
.lp-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
    backgroundCss(design, used.photo),

    /* The page and its first screen */
    `.lp-page{position:relative;z-index:1;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.lp-first{flex:1 0 auto;display:flex;flex-direction:column${used.blocks.size ? ";min-height:min(100vh,1100px);min-height:min(100dvh,1100px)" : ""}}
.lp-main{flex:1;display:flex;flex-direction:column;justify-content:center;gap:clamp(26px,min(4.4vw,5vh),56px);padding:clamp(28px,min(4.6vw,5vh),64px) var(--lp-edge)}
.lp-stack{display:flex;flex-direction:column;gap:clamp(22px,min(2.6vw,3.1vh),34px);width:100%;align-items:flex-start}
${fitted ? "" : ".lp-intro,.lp-top{container-type:inline-size}"}
.lp-intro{display:flex;flex-direction:column;gap:clamp(16px,min(2vw,2.4vh),26px);width:100%;${fitted ? "" : "max-width:940px;"}align-items:inherit}`,
    has("header") &&
      `.lp-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px;padding:clamp(20px,min(3vw,4vh),40px) var(--lp-edge) 0}
.lp-brand{display:inline-flex;align-items:center;gap:12px;min-width:0;max-width:100%;overflow-wrap:anywhere;font:var(--lp-weight) 1.3rem/${airy(brand.name, 1.15)} var(--lp-heading);${spaced(brand.name, -0.02)};text-decoration:none;color:inherit}
.lp-logo{height:${Math.max(16, Math.min(160, Number(brand.logoHeight) || 36))}px;width:auto;object-fit:contain}`,
    has("label") &&
      `.lp-label{font-weight:600;font-size:1.0625rem;line-height:1.3}
${design.labelStyle === "tag" ? ".lp-label{background:var(--lp-accent);color:var(--lp-on-accent);padding:.32em .7em;border-radius:min(var(--lp-r-small),6px)}" : ""}${design.labelStyle === "pill" ? ".lp-label{display:flex;align-items:center;gap:.6em;border:1.5px solid var(--lp-line);border-radius:99px;padding:.3em .95em;font-size:.95rem}.lp-label::before{content:\"\";width:.55em;height:.55em;border-radius:50%;background:var(--lp-accent)}" : ""}`,
    `.lp-headline{font-family:var(--lp-heading);font-weight:var(--lp-weight);${fitted ? "" : `--lp-word:${used.word.toFixed(3)};`}font-size:${fitted ? headlineSize : `max(1.5rem,min(${headlineSize},calc(98cqi/var(--lp-word))))`};line-height:${leading(config, !fitted)};letter-spacing:${tracking(config)}em;text-wrap:balance;max-width:100%;overflow-wrap:anywhere;font-kerning:normal${design.headingUppercase ? ";text-transform:uppercase" : ""}${used.word > 14 ? ";-webkit-hyphens:auto;hyphens:auto" : ""}}`,
    // Each line is measured, so that the longest one is exactly as wide as the page. On a low window it leaves room
    // for what a visitor came for: the countdown and the form are on the first screen, not below it.
    fitted &&
      `.lp-fit{container-type:inline-size;width:100%}
.lp-fit .lp-headline{text-wrap:wrap;overflow-wrap:break-word;font-size:max(1.5rem,min(calc(98.5cqi/var(--lp-fw)),max(2.2rem,calc(max(34vh,min(56vh,100vh - ${has("countdown") && has("form") ? 530 : has("countdown") || has("form") ? 395 : 230}px))/var(--lp-fwl))),22rem));--lp-fw:${fitted.wide.width.toFixed(3)};--lp-fwl:${fitted.wide.lines};--lp-fn:${fitted.narrow.width.toFixed(3)};--lp-fnl:${fitted.narrow.lines}}
.lp-n{display:none}
@media (max-width:760px){.lp-fit .lp-headline{font-size:max(1.5rem,min(calc(98.5cqi/var(--lp-fn)),max(1.8rem,calc(62vh/var(--lp-fnl))),22rem))}.lp-n{display:inline}.lp-w{display:none}}`,
    has("desc") && `.lp-desc{font-size:clamp(1.125rem,1.55vw,1.375rem);line-height:1.45;color:var(--lp-muted);max-width:36em;text-wrap:pretty}`,

    /* Layouts */
    (layout === "centered" || layout === "card") &&
      `.lp-main,.lp-main .lp-stack{align-items:center;text-align:center}
.lp-main .lp-desc,.lp-main .lp-form-note{text-wrap:balance}
.lp-main .lp-stack{max-width:1180px}
.lp-solo{justify-content:center;text-align:center}`,
    (layout === "card" || layout === "split") &&
      `.lp-panel{background:var(--lp-panel);border:${design.surfaceStyle === "outline" ? 2 : 1}px solid var(--lp-panel-line);border-radius:var(--lp-r);padding:clamp(24px,4.4vw,56px)${glass ? ";-webkit-backdrop-filter:blur(16px) saturate(140%);backdrop-filter:blur(16px) saturate(140%)" : ""}}`,
    layout === "card" && `.lp-panel.lp-stack{max-width:${fitted ? 1040 : 820}px}`,
    layout === "split" &&
      `.lp-split{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(30px,5vw,80px);align-items:center;width:100%;max-width:1240px;margin:0 auto}
@media (max-width:900px){.lp-split{grid-template-columns:minmax(0,1fr)}}`,
    layout === "poster" &&
      `.lp-main{justify-content:space-between}
.lp-top{display:flex;flex-direction:column;align-items:flex-start;gap:clamp(14px,1.8vw,26px)}
.lp-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,5vw,80px);align-items:end}
.lp-cols>:only-child{grid-column:1/-1}
@media (max-width:760px){.lp-cols{grid-template-columns:minmax(0,1fr)}}`,
    layout === "halves" &&
      `.lp-halves{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.lp-half{display:flex;flex-direction:column;justify-content:center;gap:clamp(22px,2.6vw,34px);padding:clamp(28px,4.4vw,72px) var(--lp-edge)}
.lp-half-a{justify-content:space-between;background:var(--lp-accent);color:var(--lp-on-accent);--lp-text:var(--lp-on-accent);--lp-muted:var(--lp-on-accent);--lp-rule:var(--lp-on-accent);--lp-line:color-mix(in srgb,var(--lp-on-accent) 40%,transparent)}
.lp-half-a .lp-header{padding:0}
@media (max-width:820px){.lp-halves{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto}.lp-half-a{gap:clamp(40px,12vh,120px)}}`,

    /* Frames */
    design.frame === "line" &&
      `.lp-first{position:relative}${framed}::before{content:"";position:absolute;inset:clamp(10px,1.4vw,20px);border:2px solid var(--lp-text);border-radius:var(--lp-r);pointer-events:none}
${framed}{--lp-in:clamp(6px,1vw,16px);--lp-under:clamp(26px,3vw,40px)}.lp-first{padding-inline:var(--lp-in);padding-block:clamp(8px,1vw,14px) ${used.blocks.size ? "var(--lp-in)" : "0"}}`,
    design.frame === "double" &&
      `.lp-first{position:relative}${framed}::before{content:"";position:absolute;inset:clamp(18px,2vw,28px);border:1px solid var(--lp-accent);outline:3px solid var(--lp-accent);outline-offset:5px;border-radius:var(--lp-r);pointer-events:none}
${framed}{--lp-in:clamp(14px,1.6vw,24px);--lp-under:clamp(34px,3.6vw,50px)}.lp-first{padding-inline:var(--lp-in);padding-block:clamp(16px,2vw,26px) ${used.blocks.size ? "var(--lp-in)" : "0"}}`,
    design.frame === "hazard" &&
      `.lp-page{padding-block:clamp(16px,2vw,30px)}
.lp-page::before,.lp-page::after{content:"";position:absolute;inset-inline:0;top:0;height:clamp(16px,2vw,30px);background:repeating-linear-gradient(-45deg,var(--lp-text) 0 18px,var(--lp-ground) 18px 36px)}
.lp-page::after{top:auto;bottom:0}`,

    /* Parts */
    has("status") &&
      `.lp-status{display:flex;gap:12px;align-items:flex-start;max-width:36em;overflow-wrap:anywhere;padding:14px 18px;border-inline-start:6px solid ${levels[content.statusLevel] ?? levels.info};background:var(--lp-soft);border-radius:0 min(var(--lp-r-small),14px) min(var(--lp-r-small),14px) 0;text-align:start}
[dir=rtl] .lp-status{border-radius:min(var(--lp-r-small),14px) 0 0 min(var(--lp-r-small),14px)}
.lp-status .lp-icon{flex:none;margin-top:.2em}`,
    has("progress") &&
      `.lp-progress{width:100%;max-width:34em}
.lp-progress-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-bottom:10px;font-weight:600}
.lp-progress-head span{overflow-wrap:anywhere}
.lp-progress-head strong{flex:none}
.lp-progress-track{height:18px;border-radius:min(var(--lp-r-small),9px);border:2px solid var(--lp-rule);overflow:hidden;padding:2px}
.lp-progress-bar{height:100%;border-radius:min(var(--lp-r-small),5px);background:var(--lp-accent)}
${
  design.progressStyle === "big"
    ? `.lp-progress{max-width:none}
.lp-progress-head{flex-direction:row-reverse;justify-content:flex-end;align-items:flex-end;gap:clamp(14px,2vw,26px);font-size:1.125rem}
.lp-progress-head strong{font:var(--lp-weight) clamp(5.5rem,19vw,14rem)/.8 var(--lp-heading);letter-spacing:-.05em}
.lp-progress-head span{max-width:9em;text-align:start;padding-bottom:.2em;line-height:1.2}
.lp-progress-track{height:clamp(22px,3vw,34px)}`
    : ""
}`,
    has("price") &&
      `.lp-price{display:flex;flex-direction:column;gap:8px;align-items:inherit;width:100%;container-type:inline-size}
.lp-price-value{max-width:100%;font:var(--lp-weight) max(1.5rem,min(clamp(3.2rem,9.5vw,8rem),calc(98cqi/${used.price.toFixed(3)})))/.95 var(--lp-heading);${spaced(content.price, -0.04)};color:var(--lp-accent)}
.lp-price-note{color:var(--lp-muted);font-size:1.0625rem}`,
    has("highlights") &&
      `.lp-highlights{width:100%;max-width:34em;overflow-wrap:anywhere}
.lp-highlights li{display:flex;align-items:baseline;gap:.7em;padding:.62em 0;border-top:1.5px solid var(--lp-line);font-size:1.125rem;line-height:1.35;text-align:start}
.lp-highlights li:last-child{border-bottom:1.5px solid var(--lp-line)}
.lp-highlights .lp-icon{flex:none;align-self:center}`,
    has("countdown") && countdownCss(config, used),
    has("button", "form") &&
      `.lp-btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;max-width:100%;padding:.7em 1.5em;border:2px solid transparent;border-radius:var(--lp-r-small);font:600 1.0625rem/1.2 var(--lp-body);text-align:center;text-decoration:none;cursor:pointer;overflow-wrap:anywhere}
.lp-btn-primary{background:var(--lp-accent);color:var(--lp-on-accent)}
.lp-btn-secondary{border-color:var(--lp-rule);color:var(--lp-text)}
.lp-btn-ghost{color:var(--lp-text);padding-inline:.4em;text-decoration:underline;text-underline-offset:.25em;text-decoration-thickness:2px}
.lp-btn-primary:hover{box-shadow:inset 0 0 0 2px var(--lp-on-accent)}
.lp-btn-secondary:hover{background:var(--lp-text);color:var(--lp-ground)}
.lp-btn-ghost:hover{text-decoration-thickness:4px}`,
    has("buttons") && `.lp-buttons{display:flex;flex-wrap:wrap;gap:12px;justify-content:inherit}${layout === "centered" || layout === "card" ? ".lp-buttons{justify-content:center}" : ""}`,
    has("form") &&
      `.lp-form{container-type:inline-size;width:100%;max-width:36em;display:flex;flex-direction:column;gap:12px;align-items:inherit}
.lp-form-row{display:flex;width:100%;border:2px solid var(--lp-rule);border-radius:${pill ? 32 : control}px;background:var(--lp-field);overflow:hidden}
.lp-form-row:focus-within{outline:3px solid var(--lp-accent);outline-offset:3px}
.lp-input{flex:1 1 0;min-width:0;min-height:54px;padding:0 1.1em;border:0;background:none;color:var(--lp-text);font:400 1.0625rem/1.2 var(--lp-body);text-align:start;display:flex;align-items:center}
.lp-input:focus{outline:0}
.lp-input::placeholder,span.lp-input{color:var(--lp-muted);opacity:1}
.lp-input+.lp-sr+.lp-input,.lp-input+.lp-input{border-inline-start:2px solid var(--lp-rule)}
.lp-form-row .lp-btn{border-radius:${pill ? "999px" : "0"};${pill ? "margin:5px;min-height:46px" : "border:0"}}
.lp-form.is-loading .lp-btn{cursor:progress;opacity:.75}
.lp-hp{position:absolute!important;inset-inline-start:-9999px;width:1px;height:1px;opacity:0}
.lp-form-msg{font-weight:600}
.lp-form-msg:empty{display:none}
.lp-form-msg.is-error{border-inline-start:6px solid #e02424;padding-inline-start:12px;text-align:start}
.lp-form-note{font-size:.95rem;color:var(--lp-muted)}
@container (max-width:${used.formRow}px){.lp-form-row{flex-direction:column}.lp-input{flex:none;width:100%}.lp-input+.lp-sr+.lp-input,.lp-input+.lp-input{border-inline-start:0;border-top:2px solid var(--lp-rule)}.lp-form-row .lp-btn{min-height:54px}}`,
    has("contact") &&
      `.lp-contact{display:flex;flex-wrap:wrap;gap:6px 28px;max-width:100%;font-weight:600;overflow-wrap:anywhere}
${layout === "centered" || layout === "card" ? ".lp-contact{justify-content:center}" : ""}
.lp-contact li,.lp-contact li>:only-child{display:inline-flex;align-items:center;gap:.55em;min-width:0;max-width:100%;min-height:44px;text-underline-offset:.25em}
.lp-contact .lp-icon{flex:none}
[dir=rtl] .lp-contact li>:only-child{direction:ltr;unicode-bidi:isolate}`,
    has("social") &&
      `.lp-social{display:flex;flex-wrap:wrap;gap:8px}
.lp-social a,.lp-social span{display:grid;place-items:center;width:46px;height:46px;border:2px solid var(--lp-rule);border-radius:${pill ? "50%" : "var(--lp-r-small)"};color:var(--lp-text)}
.lp-social a:hover{background:var(--lp-text);color:var(--lp-ground)}`,
    used.blocks.size > 0 && blocksCss(config, used),
    has("footer") &&
      `.lp-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 28px;padding:18px calc(var(--lp-edge) + var(--lp-in,0px)) var(--lp-under,22px);font-size:.95rem;color:var(--lp-muted);overflow-wrap:anywhere}
.lp-footer nav:not(.lp-social){display:flex;flex-wrap:wrap;gap:4px 22px}
.lp-footer nav:not(.lp-social) a{padding:.3em 0;text-underline-offset:.25em}
.lp-footer .lp-social a{width:44px;height:44px}
${layout === "centered" || layout === "card" ? ".lp-footer>:only-child{margin-inline:auto;text-align:center}" : ""}${used.blocks.size ? ".lp-footer{background:var(--lp-ground);border-top:1.5px solid var(--lp-line)}" : ""}`,
    used.notices &&
      `/* Only while editing: never part of an exported page. */
.lp-notice{max-width:36em;width:100%;padding:12px 16px;border:2px dashed var(--lp-text);background:var(--lp-ground);color:var(--lp-text);font:400 .95rem/1.4 system-ui,sans-serif;text-align:start}
.lp-notice strong{display:block}`,

    /* Upright digits everywhere. After all others, because each "font" above sets them back. */
    `.lp-body,.lp-body *{font-variant-numeric:lining-nums}
.lp-cd-units *,.lp-progress-head strong{font-variant-numeric:lining-nums tabular-nums}`,
    `@keyframes lp-in{from{clip-path:inset(-30% -5% 130% -5%)}to{clip-path:inset(-30% -5% -20% -5%)}}
.lp-reveal>*{animation:lp-in .6s cubic-bezier(.2,.7,.2,1) backwards}
.lp-reveal>*+*{animation-delay:.12s}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}`,
  ];
  return `${sections.filter(Boolean).join("\n")}\n`;
}

/** Numbers and captions are sized from their count and length, so that they fit on every screen without a break inside a word. */
function countdownCss(config: PageConfig, used: Used): string {
  const { countdownStyle: style } = config.design;
  const { units, number, caption, captions } = used.count;
  // The row does not get wider than this, however wide the page is.
  const most = { boxes: "36em", outline: "36em", flip: "46em" }[style as string];
  const across = (pad: number, width: number) => `calc((${most ? `min(100cqi,${most})` : "100cqi"}/var(--lp-n) - ${pad}px)/${width.toFixed(3)})`;
  const longest = Math.max(2, caption);
  const cap = (pad: number) => `clamp(.62rem,${across(pad, longest)},1rem)`;
  // In a row of four the words would be smaller than 12 px here: two and two then, and larger.
  const pairs = (pad: number, columns: string, more = "") =>
    units === 4 ? `\n@container (max-width:${Math.ceil(4 * (12 * longest + pad))}px){.lp-cd-units{--lp-n:2;grid-template-columns:${columns}}${more}}` : "";
  const halves = "repeat(2,minmax(0,1fr))";
  // On one line: the numbers share what the words and the gaps leave over.
  const words = Math.ceil(captions * 17 + (units - 1) * 19);
  const numbers = units * (number + 0.32);
  const centred = config.design.layout === "centered" || config.design.layout === "card";
  const common = `.lp-countdown{container-type:inline-size;width:100%;display:flex;flex-direction:column;gap:14px;align-items:inherit}
.lp-cd-label{font-weight:600}
.lp-cd-units{--lp-n:${units};width:100%}
.lp-cd-num{display:block;font-family:var(--lp-heading);font-weight:var(--lp-weight);line-height:1;letter-spacing:-.03em;white-space:nowrap}
.lp-cd-cap{display:block;line-height:1.25;overflow-wrap:break-word}
.lp-cd-date{color:var(--lp-muted)}
.lp-cd-expired{font-size:1.375rem;font-weight:600;line-height:1.3;border-inline-start:6px solid var(--lp-accent);padding-inline-start:16px;text-align:start}`;
  const grid = `.lp-cd-units{display:grid;grid-template-columns:repeat(${units},minmax(0,1fr));gap:10px;text-align:center}`;
  const looks: Record<typeof style, string> = {
    boxes: `${grid}
.lp-cd-units{max-width:${most}}
.lp-cd-unit{padding:16px 6px 14px;background:var(--lp-panel);border:1.5px solid var(--lp-panel-line);border-radius:min(var(--lp-r),20px)}
.lp-cd-num{font-size:clamp(1.4rem,${across(24, number)},3.6rem)}
.lp-cd-cap{font-size:${cap(24)};margin-top:6px}${pairs(24, halves)}`,
    outline: `${grid}
.lp-cd-units{max-width:${most}}
.lp-cd-unit{padding:16px 6px 14px;border:2px solid var(--lp-accent);border-radius:min(var(--lp-r),20px)}
.lp-cd-num{color:var(--lp-accent);font-size:clamp(1.4rem,${across(24, number)},3.6rem)}
.lp-cd-cap{font-size:${cap(24)};margin-top:6px}${pairs(24, halves)}`,
    // All columns as wide as the widest, so that each colon stands in the middle between two numbers.
    minimal: `.lp-countdown{--lp-gap:clamp(8px,2.6cqi,22px)}
.lp-cd-units{display:grid;grid-template-columns:repeat(${units},1fr);width:max-content;max-width:100%;${centred ? "margin-inline:auto" : "margin-inline-start:calc(-1*var(--lp-gap))"};text-align:center}
.lp-cd-unit{position:relative;padding-inline:var(--lp-gap)}
.lp-cd-unit+.lp-cd-unit::before{content:":";position:absolute;inset-inline-start:0;top:0;transform:translateX(-50%);font:var(--lp-weight) var(--lp-cd)/1 var(--lp-heading)}
[dir=rtl] .lp-cd-unit+.lp-cd-unit::before{transform:translateX(50%)}
.lp-cd-units{--lp-cd:clamp(1.9rem,${across(30, number)},4.6rem)}
.lp-cd-num{font-size:var(--lp-cd)}
.lp-cd-cap{font-size:${cap(20)};margin-top:6px}${pairs(20, "repeat(2,1fr)", `.lp-cd-units{row-gap:14px}.lp-cd-unit:nth-child(odd)::before{display:none}`)}`,
    band: `${grid}
.lp-cd-units{gap:0;border-block:2px solid var(--lp-rule)}
.lp-cd-unit{padding:clamp(12px,1.8cqi,24px) 4px clamp(10px,1.4cqi,18px)}
.lp-cd-unit+.lp-cd-unit{border-inline-start:2px solid var(--lp-rule)}
.lp-cd-num{font-size:clamp(1.8rem,min(${across(20, number * 1.06)},17vh),15rem);color:var(--lp-accent);line-height:.95}
.lp-cd-cap{font-size:${cap(16)};margin-top:8px}${pairs(16, halves, `.lp-cd-unit:nth-child(3){border-inline-start:0}.lp-cd-unit:nth-child(n+3){border-top:2px solid var(--lp-rule)}.lp-cd-num{font-size:min(4.8rem,${across(20, number * 1.06)})}`)}`,
    flip: `${grid}
.lp-cd-units{max-width:${most};perspective:700px}
.lp-cd-num{position:relative;padding:.16em 0 .18em;background:var(--lp-text);color:var(--lp-ground);border-radius:min(var(--lp-r),14px);font-size:clamp(1.7rem,${across(16, number * 1.02)},7rem);overflow:hidden}
.lp-cd-num::after{content:"";position:absolute;inset-inline:0;top:calc(50% - .015em);height:max(1px,.03em);background:var(--lp-text)}
.lp-cd-num.is-new{animation:lp-flip .28s cubic-bezier(.3,.6,.3,1)}
.lp-cd-cap{font-size:${cap(10)};margin-top:8px}${pairs(10, halves, `.lp-cd-num{font-size:min(4rem,${across(16, number * 1.02)})}`)}
@keyframes lp-flip{from{transform:rotateX(-70deg)}to{transform:none}}`,
    line: `.lp-cd-units{display:flex;flex-wrap:wrap;gap:.35em 1.1em;${centred ? "justify-content:center;" : ""}align-items:baseline}
.lp-cd-unit{display:inline-flex;align-items:baseline;gap:.32em}
.lp-cd-num{font-size:clamp(2rem,calc((99cqi - ${words}px)/${numbers.toFixed(3)}),4rem)}
.lp-cd-cap{font-size:1.0625rem}
${units === 4 ? `@container (max-width:${Math.ceil(words + numbers * 32)}px){.lp-cd-units{display:grid;grid-template-columns:repeat(2,max-content);gap:.35em 1.6em}}` : ""}`,
  };
  return `${common}\n${looks[style] ?? looks.boxes}`;
}

function blocksCss(config: PageConfig, used: Used): string {
  const has = (...some: BlockKind[]) => some.some((kind) => used.blocks.has(kind));
  const titles = config.blocks.map((block) => block.title).join(" ");
  const quotes = config.blocks.flatMap((block) => (block.kind === "quote" ? block.items.map((item) => item.text) : [])).join(" ");
  const prices = config.blocks.flatMap((block) => block.items.map((item) => item.price)).join(" ");
  return [
    `.lp-blocks{position:relative;background:var(--lp-ground)}
.lp-block{padding:clamp(48px,8vw,120px) calc(var(--lp-edge) + var(--lp-in,0px));overflow-wrap:anywhere}
.lp-block>div{max-width:1240px;margin:0 auto}
.lp-tone-tint{background:var(--lp-soft)}
.lp-tone-accent{background:var(--lp-accent);color:var(--lp-on-accent);--lp-text:var(--lp-on-accent);--lp-muted:var(--lp-on-accent);--lp-rule:var(--lp-on-accent);--lp-line:color-mix(in srgb,var(--lp-on-accent) 40%,transparent)}
.lp-tone-page+.lp-tone-page{padding-top:0}
.lp-title{font:var(--lp-weight) clamp(2rem,4.6vw,4.25rem)/${airy(titles, 1)} var(--lp-heading);letter-spacing:${tracking(config, titles)}em;text-wrap:balance;max-width:16em;-webkit-hyphens:auto;hyphens:auto;-webkit-hyphenate-limit-before:8;-webkit-hyphenate-limit-after:8;hyphenate-limit-chars:18 8 8${config.design.headingUppercase ? ";text-transform:uppercase" : ""}}
.lp-lead{margin-top:.8em;max-width:34em;font-size:clamp(1.125rem,1.5vw,1.3rem);color:var(--lp-muted);text-wrap:pretty}
.lp-list{margin-top:clamp(28px,4vw,56px)}
.lp-block h3{font:600 1.3rem/1.2 var(--lp-body);text-wrap:balance}
.lp-block li p{margin-top:.5em;color:var(--lp-muted);text-wrap:pretty}`,
    has("features") &&
      `.lp-b-features .lp-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:clamp(24px,3.4vw,48px)}
.lp-b-features li{border-top:3px solid var(--lp-rule);padding-top:18px}`,
    has("questions") &&
      `.lp-b-questions>div{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(24px,5vw,80px);align-items:start}
.lp-b-questions .lp-list{margin:0;border-bottom:2px solid var(--lp-rule)}
.lp-b-questions .lp-list:only-child{grid-column:1/-1}
.lp-b-questions li{border-top:2px solid var(--lp-rule)}
.lp-b-questions summary,.lp-b-questions .lp-summary{display:flex;justify-content:space-between;gap:20px;padding:18px 0;font-weight:600;font-size:1.2rem;line-height:1.3;cursor:pointer;list-style:none}
.lp-b-questions summary::-webkit-details-marker{display:none}
.lp-b-questions summary::after{content:"";flex:none;width:18px;height:18px;margin-top:.2em;background:linear-gradient(currentColor,currentColor) center/18px 3px no-repeat,linear-gradient(currentColor,currentColor) center/3px 18px no-repeat}
.lp-b-questions details[open] summary::after{background-size:18px 3px,0 0}
.lp-b-questions details p{padding-bottom:22px;margin-top:0;max-width:38em}
@media (max-width:760px){.lp-b-questions>div{grid-template-columns:minmax(0,1fr)}}`,
    has("pictures") &&
      `.lp-b-pictures .lp-list{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(8px,1.2vw,16px)}
.lp-b-pictures li{grid-column:span 2}
.lp-b-pictures li:nth-child(5n+1){grid-column:span 4;grid-row:span 2}
.lp-b-pictures .lp-few-1 li{grid-column:1/-1}.lp-b-pictures .lp-few-2 li{grid-column:span 3;grid-row:auto}.lp-b-pictures .lp-few-4 li{grid-column:span 3;grid-row:auto}
.lp-b-pictures figure{display:flex;flex-direction:column;height:100%}
.lp-b-pictures img{flex:1;width:100%;min-height:0;aspect-ratio:4/3;object-fit:cover;border-radius:min(var(--lp-r),20px)}
.lp-b-pictures figcaption{padding-top:8px;font-size:.95rem;color:var(--lp-muted)}
@media (max-width:760px){.lp-b-pictures .lp-list li,.lp-b-pictures .lp-list li:nth-child(5n+1){grid-column:span 3;grid-row:auto}.lp-b-pictures .lp-list li:first-child{grid-column:1/-1}}`,
    has("team") &&
      `.lp-b-team .lp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(46%,210px),1fr));gap:clamp(20px,2.6vw,36px)}
.lp-face{display:grid;place-items:center;aspect-ratio:1;margin-bottom:14px;background:var(--lp-accent);color:var(--lp-on-accent);font:var(--lp-weight) 3.6rem/1 var(--lp-heading);border-radius:min(var(--lp-r),20px);overflow:hidden}
.lp-face img{width:100%;height:100%;object-fit:cover}
.lp-tone-accent .lp-face{background:var(--lp-on-accent);color:var(--lp-accent)}
.lp-block.lp-b-team li p{margin-top:.2em}`,
    has("quote") &&
      `.lp-b-quote .lp-list{display:grid;gap:clamp(36px,5vw,72px)}
.lp-b-quote .lp-list:first-child{margin-top:0}
.lp-b-quote blockquote{font:var(--lp-weight) clamp(1.7rem,4vw,3.6rem)/${airy(quotes, 1.12)} var(--lp-heading);${spaced(quotes, -0.02)};text-wrap:balance;max-width:21em;hanging-punctuation:first last}
.lp-b-quote figcaption{display:flex;align-items:center;gap:14px;margin-top:24px;font-weight:600}
.lp-b-quote figcaption span{display:block;font-weight:400;color:var(--lp-muted)}
.lp-b-quote .lp-face{width:60px;margin:0;font-size:1.4rem}`,
    has("prices") &&
      `.lp-b-prices .lp-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:0;border:2px solid var(--lp-rule);border-radius:min(var(--lp-r),20px);overflow:hidden}
.lp-b-prices li{display:flex;flex-direction:column;align-items:flex-start;gap:14px;padding:clamp(22px,2.6vw,36px);outline:1px solid var(--lp-rule)}
.lp-b-prices .is-strong{background:var(--lp-accent);color:var(--lp-on-accent);--lp-text:var(--lp-on-accent);--lp-muted:var(--lp-on-accent);--lp-line:color-mix(in srgb,var(--lp-on-accent) 40%,transparent)}
.lp-tone-accent .is-strong{background:var(--lp-on-accent);color:var(--lp-accent);--lp-text:var(--lp-accent);--lp-muted:var(--lp-accent);--lp-rule:var(--lp-accent)}
.lp-b-prices .lp-list>li{container-type:inline-size}
.lp-plan-price{font:var(--lp-weight) max(1.4rem,min(clamp(2.4rem,4vw,3.6rem),calc(98cqi/${used.plan.toFixed(3)})))/1 var(--lp-heading);${spaced(prices, -0.035)}}
.lp-block.lp-b-prices li p{margin:0}
.lp-plan-list{width:100%;margin-bottom:auto}
.lp-b-prices .lp-plan-list li{display:block;padding:.55em 0;outline:0;border-top:1.5px solid var(--lp-line)}
.lp-b-prices .lp-btn{margin-top:8px;width:100%;background:var(--lp-text);color:var(--lp-ground)}
.lp-b-prices .is-strong .lp-btn{background:var(--lp-on-accent);color:var(--lp-accent)}
.lp-tone-accent .lp-btn{background:var(--lp-on-accent);color:var(--lp-accent)}
.lp-tone-accent .is-strong .lp-btn{background:var(--lp-accent);color:var(--lp-on-accent)}`,
    has("text") &&
      `.lp-b-text>div{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(20px,5vw,80px)}
.lp-prose{font-size:clamp(1.125rem,1.5vw,1.3rem);line-height:1.55;max-width:36em}
.lp-prose:only-child{grid-column:1/-1}
.lp-prose p+p{margin-top:1em}
@media (max-width:760px){.lp-b-text>div{grid-template-columns:minmax(0,1fr)}}`,
  ]
    .filter(Boolean)
    .join("\n");
}
