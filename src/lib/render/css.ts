import type { PageConfig } from "../types";
import { CUSTOM_FONT_PREFIX, getFont } from "../fonts";

export function safeColor(value: string, fallback: string): string {
  return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value || "") ? value : fallback;
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = safeColor(hex, "#000000").slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3).replace(/\.?0+$/, "") || "0"})`;
}

export function fontStack(id: string, config: PageConfig): string {
  if (id.startsWith(CUSTOM_FONT_PREFIX)) {
    const font = config.design.customFonts.find((f) => f.id === id.slice(CUSTOM_FONT_PREFIX.length));
    if (font) return `"${font.family.replace(/["\\]/g, "")}", system-ui, sans-serif`;
    return getFont("system-sans").stack;
  }
  return getFont(id).stack;
}

/** Deterministic PRNG so generated backgrounds are stable between renders. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starShadows(count: number, rand: () => number, c1: string, c2: string): string {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.round(rand() * 2000);
    const y = Math.round(rand() * 2000);
    out.push(`${x}px ${y}px ${rand() > 0.5 ? c1 : c2}`);
  }
  return out.join(", ");
}

const HEADLINE_SIZES = {
  sm: "clamp(1.9rem, 4.2vw, 2.75rem)",
  md: "clamp(2.2rem, 5.2vw, 3.6rem)",
  lg: "clamp(2.5rem, 6.6vw, 4.6rem)",
  xl: "clamp(2.9rem, 8.4vw, 6rem)",
};

export interface CssAssetUrls {
  background?: string;
  fonts: Record<string, string>;
}

export function buildCss(config: PageConfig, urls: CssAssetUrls): string {
  const d = config.design;
  const bg = d.background;
  const text = safeColor(d.textColor, "#111111");
  const muted = safeColor(d.mutedColor, "#666666");
  const accent = safeColor(d.accentColor, "#111111");
  const accentText = safeColor(d.accentTextColor, "#ffffff");
  const surface = safeColor(d.surfaceColor, "#ffffff");
  const c1 = safeColor(d.animColor1, accent);
  const c2 = safeColor(d.animColor2, accent);
  const radius = Math.max(0, Math.min(40, Number(d.radius) || 0));
  const speed = Math.max(0.2, Math.min(3, Number(d.animSpeed) || 1));
  const dur = (base: number) => `${(base / speed).toFixed(1)}s`;
  const op = Math.max(0, Math.min(100, d.surfaceOpacity)) / 100;

  let surfaceBg = "transparent";
  let surfaceBorder = "transparent";
  let surfaceBlur = "none";
  let surfaceShadow = "none";
  switch (d.surfaceStyle) {
    case "glass":
      surfaceBg = rgba(surface, op);
      surfaceBorder = rgba(text, 0.14);
      surfaceBlur = "blur(16px) saturate(140%)";
      surfaceShadow = `0 20px 50px -24px ${rgba("#000000", 0.35)}`;
      break;
    case "solid":
      surfaceBg = rgba(surface, Math.max(op, 0.6));
      surfaceBorder = rgba(text, 0.08);
      surfaceShadow = `0 1px 2px ${rgba("#000000", 0.05)}, 0 18px 40px -20px ${rgba("#000000", 0.22)}`;
      break;
    case "outline":
      surfaceBg = rgba(surface, op);
      surfaceBorder = rgba(text, 0.16);
      break;
    case "none":
      break;
  }

  const baseColor =
    bg.kind === "solid"
      ? safeColor(bg.color, "#ffffff")
      : bg.kind === "gradient"
        ? safeColor(bg.gradientTo, "#000000")
        : safeColor(bg.color, "#000000");

  let bgLayer = "";
  if (bg.kind === "gradient") {
    const stops = [bg.gradientFrom, ...(bg.useVia ? [bg.gradientVia] : []), bg.gradientTo]
      .map((c) => safeColor(c, "#000000"))
      .join(", ");
    bgLayer = bg.gradientRadial
      ? `radial-gradient(ellipse 120% 90% at 50% 0%, ${stops})`
      : `linear-gradient(${Math.round(Number(bg.gradientAngle) || 0)}deg, ${stops})`;
  }

  const fontFaces = d.customFonts
    .filter((f) => urls.fonts[f.id])
    .map(
      (f) =>
        `@font-face{font-family:"${f.family.replace(/["\\]/g, "")}";src:url("${urls.fonts[f.id]}");font-display:swap;font-weight:100 900;}`,
    )
    .join("\n");

  const rand = seeded(1337);
  const stars1 = starShadows(90, rand, c1, c2);
  const stars2 = starShadows(45, rand, c1, c2);
  const stars3 = starShadows(18, rand, c1, c2);

  const waveSvg = (color: string, opacity: number) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 320' preserveAspectRatio='none'><path fill='${color}' fill-opacity='${opacity}' d='M0,160 C240,230 480,230 720,160 C960,90 1200,90 1440,160 L1440,320 L0,320 Z'/></svg>`,
    )}")`;

  const animationCss: Record<string, string> = {
    aurora: `.lp-aurora span{position:absolute;width:60vmax;height:60vmax;border-radius:50%;filter:blur(90px);will-change:transform}
.lp-aurora span:nth-child(1){background:var(--lp-c1);top:-25vmax;left:-15vmax;animation:lp-drift-a ${dur(22)} ease-in-out infinite alternate}
.lp-aurora span:nth-child(2){background:var(--lp-c2);bottom:-30vmax;right:-20vmax;animation:lp-drift-b ${dur(26)} ease-in-out infinite alternate}
.lp-aurora span:nth-child(3){background:var(--lp-c1);opacity:.6;top:30%;left:45%;width:35vmax;height:35vmax;animation:lp-drift-c ${dur(18)} ease-in-out infinite alternate}
@keyframes lp-drift-a{to{transform:translate(18vmax,12vmax) scale(1.15)}}
@keyframes lp-drift-b{to{transform:translate(-16vmax,-14vmax) scale(1.1)}}
@keyframes lp-drift-c{to{transform:translate(-22vmax,8vmax) scale(.85)}}`,
    gradient: `.lp-gradient-shift{background:linear-gradient(120deg,var(--lp-c1),var(--lp-c2),var(--lp-c1),var(--lp-c2));background-size:300% 300%;animation:lp-shift ${dur(16)} ease-in-out infinite alternate}
@keyframes lp-shift{from{background-position:0% 50%}to{background-position:100% 50%}}`,
    grid: `.lp-grid-plane{position:absolute;left:-50%;right:-50%;top:45%;bottom:-60%;transform-origin:50% 0;transform:perspective(520px) rotateX(62deg);background-image:linear-gradient(var(--lp-c1) 1px,transparent 1px),linear-gradient(90deg,var(--lp-c1) 1px,transparent 1px);background-size:56px 56px;animation:lp-grid ${dur(3)} linear infinite;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 35%);mask-image:linear-gradient(to bottom,transparent,#000 35%)}
.lp-grid-glow{position:absolute;left:50%;top:38%;width:70vmax;height:28vmax;transform:translateX(-50%);background:radial-gradient(closest-side,var(--lp-c2),transparent);filter:blur(30px);opacity:.7}
@keyframes lp-grid{from{background-position:0 0}to{background-position:0 56px}}`,
    stars: `.lp-stars i{position:absolute;top:0;left:0;border-radius:50%;background:transparent;animation:lp-stars-move linear infinite}
.lp-stars i::after{content:"";position:absolute;top:2000px;left:0;width:inherit;height:inherit;border-radius:50%;box-shadow:inherit}
.lp-stars i:nth-child(1){width:1px;height:1px;box-shadow:${stars1};animation-duration:${dur(150)}}
.lp-stars i:nth-child(2){width:2px;height:2px;box-shadow:${stars2};animation-duration:${dur(100)}}
.lp-stars i:nth-child(3){width:3px;height:3px;box-shadow:${stars3};animation-duration:${dur(70)};opacity:.8}
@keyframes lp-stars-move{from{transform:translateY(0)}to{transform:translateY(-2000px)}}`,
    bubbles: `.lp-bubbles span{position:absolute;bottom:-160px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.55),var(--c) 60%);animation:lp-rise var(--d) linear infinite;animation-delay:var(--delay)}
@keyframes lp-rise{0%{transform:translate(0,0)}50%{transform:translate(30px,-60vh)}100%{transform:translate(-20px,-125vh)}}`,
    waves: `.lp-waves div{position:absolute;left:0;right:0;bottom:0;background-repeat:repeat-x;background-size:1440px 100%;animation:lp-wave linear infinite}
.lp-waves div:nth-child(1){height:38%;background-image:${waveSvg(c1, 0.55)};animation-duration:${dur(22)}}
.lp-waves div:nth-child(2){height:30%;background-image:${waveSvg(c2, 0.55)};animation-duration:${dur(16)};animation-direction:reverse}
.lp-waves div:nth-child(3){height:22%;background-image:${waveSvg(c1, 0.8)};animation-duration:${dur(11)}}
@keyframes lp-wave{from{background-position-x:0}to{background-position-x:1440px}}`,
  };

  return `${fontFaces}
:root{
  --lp-text:${text};
  --lp-muted:${muted};
  --lp-accent:${accent};
  --lp-accent-text:${accentText};
  --lp-accent-soft:${rgba(accent, 0.16)};
  --lp-line:${rgba(text, 0.14)};
  --lp-soft:${rgba(text, 0.06)};
  --lp-surface-bg:${surfaceBg};
  --lp-surface-border:${surfaceBorder};
  --lp-surface-blur:${surfaceBlur};
  --lp-surface-shadow:${surfaceShadow};
  --lp-input-bg:${d.surfaceStyle === "none" ? rgba(text, 0.05) : surfaceBg === "transparent" ? rgba(text, 0.04) : surfaceBg};
  --lp-r-panel:${radius}px;
  --lp-r-card:${Math.round(radius * 0.8)}px;
  --lp-r-control:${radius >= 24 ? 999 : Math.round(radius * 0.75)}px;
  --lp-heading:${fontStack(d.headingFont, config)};
  --lp-body:${fontStack(d.bodyFont, config)};
  --lp-heading-weight:${Number(d.headingWeight) || 700};
  --lp-headline-size:${HEADLINE_SIZES[d.headlineScale] ?? HEADLINE_SIZES.lg};
  --lp-logo-h:${Math.max(16, Math.min(160, Number(config.brand.logoHeight) || 36))}px;
  --lp-anim-opacity:${(Math.max(0, Math.min(100, d.animOpacity)) / 100).toFixed(2)};
  --lp-c1:${c1};
  --lp-c2:${c2};
  color-scheme:${hexToRgb(baseColor).reduce((a, b) => a + b, 0) / 3 < 128 ? "dark" : "light"};
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
html,body{min-height:100%}
body{font-family:var(--lp-body);color:var(--lp-text);background-color:${baseColor};line-height:1.6;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;overflow-x:hidden}
img,svg{display:block;max-width:100%}
a{color:inherit}
.lp-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.lp-hp{position:absolute!important;left:-9999px;width:1px;height:1px;opacity:0}

/* Background */
.lp-bg{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.lp-bg-base{position:absolute;inset:0;${bgLayer ? `background:${bgLayer};` : ""}}
${
  bg.kind === "image" && urls.background
    ? `.lp-bg-image{position:absolute;inset:${bg.blur > 0 ? `-${bg.blur * 2}px` : "0"};background:url("${urls.background}") center/cover no-repeat;${bg.blur > 0 ? `filter:blur(${bg.blur}px);` : ""}}
.lp-bg-overlay{position:absolute;inset:0;background:${rgba(safeColor(bg.overlayColor, "#000000"), bg.overlayOpacity / 100)}}`
    : ""
}
.lp-anim{position:absolute;inset:0;opacity:var(--lp-anim-opacity)}
${animationCss[d.animation] ?? ""}

/* Layout */
.lp-page{position:relative;z-index:1;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.lp-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px clamp(20px,5vw,56px)}
.lp-align-center .lp-header.lp-header-solo{justify-content:center}
.lp-brand{display:inline-flex;align-items:center;gap:12px;font-family:var(--lp-heading);font-weight:700;font-size:1.15rem;letter-spacing:-.01em;text-decoration:none;color:var(--lp-text)}
.lp-logo{height:var(--lp-logo-h);width:auto;object-fit:contain}
.lp-main{flex:1;display:flex;align-items:center;padding:24px clamp(20px,5vw,56px) 56px}
.lp-container{width:100%;max-width:1160px;margin:0 auto}
.lp-stack{display:flex;flex-direction:column;gap:30px;width:100%}
.lp-align-center .lp-stack{align-items:center;text-align:center;max-width:780px;margin:0 auto}
.lp-align-left .lp-stack{align-items:flex-start;text-align:start;max-width:720px}
.lp-panel{background:var(--lp-surface-bg);border:1px solid var(--lp-surface-border);-webkit-backdrop-filter:var(--lp-surface-blur);backdrop-filter:var(--lp-surface-blur);border-radius:var(--lp-r-panel);box-shadow:var(--lp-surface-shadow);padding:clamp(28px,5vw,56px)}
.lp-layout-card .lp-stack{max-width:760px}
.lp-split{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(32px,5vw,72px);align-items:center}
.lp-split .lp-aside{display:flex;flex-direction:column;gap:28px}
@media (max-width:900px){.lp-split{grid-template-columns:minmax(0,1fr)}}
.lp-intro{display:flex;flex-direction:column;gap:18px;align-items:inherit}

/* Content */
.lp-eyebrow{display:inline-flex;align-items:center;gap:10px;padding:6px 14px 6px 12px;border-radius:999px;background:var(--lp-surface-bg);border:1px solid var(--lp-line);font-size:.78rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--lp-text)}
.lp-dot{position:relative;width:8px;height:8px;border-radius:50%;background:var(--lp-accent)}
.lp-dot::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--lp-accent);animation:lp-ping 2s cubic-bezier(0,0,.2,1) infinite}
@keyframes lp-ping{75%,100%{transform:scale(2.6);opacity:0}}
.lp-headline{font-family:var(--lp-heading);font-weight:var(--lp-heading-weight);font-size:var(--lp-headline-size);line-height:1.04;letter-spacing:-.025em;text-wrap:balance;${d.headingUppercase ? "text-transform:uppercase;letter-spacing:.01em;" : ""}}
.lp-desc{font-size:clamp(1.02rem,1.6vw,1.2rem);color:var(--lp-muted);max-width:620px;text-wrap:pretty}
.lp-status{display:flex;gap:12px;align-items:flex-start;max-width:580px;padding:14px 18px;border-radius:var(--lp-r-card);background:color-mix(in srgb,var(--lp-level) 12%,transparent);border:1px solid color-mix(in srgb,var(--lp-level) 40%,transparent);text-align:start;font-size:.95rem}
.lp-status .lp-icon{flex:none;color:var(--lp-level);margin-top:2px}
.lp-level-info{--lp-level:#3b82f6}.lp-level-warning{--lp-level:#f59e0b}.lp-level-success{--lp-level:#22c55e}.lp-level-progress{--lp-level:var(--lp-accent)}
.lp-progress{width:100%;max-width:520px}
.lp-progress-head{display:flex;justify-content:space-between;gap:12px;font-size:.85rem;color:var(--lp-muted);margin-bottom:8px}
.lp-progress-head strong{color:var(--lp-text);font-variant-numeric:tabular-nums}
.lp-progress-track{height:10px;border-radius:999px;background:var(--lp-soft);overflow:hidden;border:1px solid var(--lp-line)}
.lp-progress-bar{height:100%;border-radius:inherit;background-color:var(--lp-accent);background-image:linear-gradient(45deg,rgba(255,255,255,.22) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.22) 50%,rgba(255,255,255,.22) 75%,transparent 75%);background-size:22px 22px;animation:lp-stripes 1.2s linear infinite}
@keyframes lp-stripes{to{background-position:22px 0}}
.lp-price{display:flex;flex-direction:column;gap:2px;align-items:inherit}
.lp-price-value{font-family:var(--lp-heading);font-weight:var(--lp-heading-weight);font-size:clamp(2.6rem,6vw,4rem);line-height:1.05;color:var(--lp-accent);letter-spacing:-.02em}
.lp-price-note{color:var(--lp-muted);font-size:.95rem}
.lp-highlights{list-style:none;display:flex;flex-direction:column;gap:10px}
.lp-align-center .lp-highlights{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:10px 22px}
.lp-highlights li{display:flex;align-items:center;gap:10px;color:var(--lp-text);font-size:.98rem}
.lp-highlights .lp-icon{flex:none;width:22px;height:22px;padding:4px;border-radius:50%;background:var(--lp-accent-soft);color:var(--lp-accent)}

/* Countdown */
.lp-countdown{display:flex;flex-direction:column;gap:14px;align-items:inherit;width:100%}
.lp-cd-label{font-size:.8rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--lp-muted)}
.lp-cd-units{display:flex;gap:12px;flex-wrap:nowrap;max-width:100%}
.lp-align-center .lp-cd-units{justify-content:center}
.lp-cd-unit{display:flex;flex-direction:column;align-items:center;min-width:0;flex:0 1 96px}
.lp-cd-num{font-family:var(--lp-heading);font-weight:var(--lp-heading-weight);font-size:clamp(1.8rem,5vw,2.9rem);line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.lp-cd-cap{font-size:.72rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--lp-muted);margin-top:4px}
.lp-cd-boxes .lp-cd-unit{padding:16px 8px 14px;background:var(--lp-surface-bg);border:1px solid var(--lp-line);border-radius:var(--lp-r-card);-webkit-backdrop-filter:var(--lp-surface-blur);backdrop-filter:var(--lp-surface-blur)}
.lp-cd-outline .lp-cd-unit{padding:16px 8px 14px;border:1px solid var(--lp-accent);border-radius:var(--lp-r-card)}
.lp-cd-outline .lp-cd-num{color:var(--lp-accent)}
.lp-cd-minimal .lp-cd-units{gap:0}
.lp-cd-minimal .lp-cd-unit{flex:0 1 auto;position:relative;padding:0 clamp(10px,2.4vw,22px)}
.lp-cd-minimal .lp-cd-unit+.lp-cd-unit::before{content:":";position:absolute;inset-inline-start:-.12em;top:0;font-family:var(--lp-heading);font-size:clamp(2.2rem,6vw,3.6rem);line-height:1.05;color:var(--lp-muted);opacity:.6}
.lp-cd-minimal .lp-cd-num{font-size:clamp(2.2rem,6vw,3.6rem)}
.lp-align-left .lp-cd-minimal .lp-cd-unit:first-child{padding-inline-start:0}
.lp-cd-date{font-size:.88rem;color:var(--lp-muted)}
@media (max-width:400px){.lp-cd-cap{letter-spacing:.04em}}
@media (max-width:374px){.lp-cd-units{gap:6px}.lp-cd-cap{font-size:.6rem}.lp-cd-boxes .lp-cd-unit,.lp-cd-outline .lp-cd-unit{padding:12px 2px 10px}.lp-cd-minimal .lp-cd-unit{padding:0 8px}}
.lp-cd-expired{font-size:1.05rem;font-weight:600;color:var(--lp-text);padding:14px 18px;border-radius:var(--lp-r-card);background:var(--lp-accent-soft);border:1px solid var(--lp-line)}

/* Buttons & form */
.lp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 22px;border-radius:var(--lp-r-control);font:inherit;font-weight:600;font-size:.96rem;line-height:1;text-decoration:none;border:1px solid transparent;cursor:pointer;transition:transform .15s ease,filter .15s ease,background-color .15s ease,opacity .15s ease;white-space:nowrap}
.lp-btn:hover{transform:translateY(-1px)}
.lp-btn:focus-visible,.lp-input:focus-visible,.lp-social a:focus-visible{outline:3px solid ${rgba(accent, 0.45)};outline-offset:2px}
.lp-btn-primary{background:var(--lp-accent);color:var(--lp-accent-text)}
.lp-btn-primary:hover{filter:brightness(1.08)}
.lp-btn-secondary{background:var(--lp-surface-bg);color:var(--lp-text);border-color:var(--lp-line);-webkit-backdrop-filter:var(--lp-surface-blur);backdrop-filter:var(--lp-surface-blur)}
.lp-btn-secondary:hover{background:var(--lp-soft)}
.lp-btn-ghost{background:transparent;color:var(--lp-text);padding:0 8px}
.lp-btn-ghost:hover{text-decoration:underline;text-underline-offset:4px}
.lp-btn .lp-icon{width:16px;height:16px}
.lp-buttons{display:flex;flex-wrap:wrap;gap:12px}
.lp-align-center .lp-buttons{justify-content:center}
.lp-form{width:100%;max-width:540px;display:flex;flex-direction:column;gap:10px}
.lp-align-center .lp-form{align-items:center}
.lp-form-row{display:flex;gap:10px;width:100%}
.lp-input{flex:1 1 auto;min-width:0;min-height:48px;padding:0 16px;border-radius:var(--lp-r-control);border:1px solid var(--lp-line);background:var(--lp-input-bg);color:var(--lp-text);font:inherit;font-size:1rem}
.lp-input::placeholder{color:var(--lp-muted);opacity:.85}
.lp-form .lp-btn{flex:0 1 auto}
.lp-btn{white-space:normal;overflow-wrap:anywhere;max-width:100%;padding-block:10px;line-height:1.25}
.lp-cd-cap{max-width:100%;text-align:center;overflow-wrap:anywhere;hyphens:auto}
.lp-headline,.lp-desc,.lp-footer,.lp-notice,.lp-brand,.lp-form-note{overflow-wrap:anywhere}
[dir=rtl] .lp-contact a{direction:ltr;unicode-bidi:isolate}
[dir=rtl] .lp-btn svg{transform:scaleX(-1)}
html:is(:lang(ar),:lang(ur)) :is(.lp-headline,.lp-brand,.lp-cd-label,.lp-cd-cap,.lp-desc,.lp-eyebrow,.lp-btn,.lp-form-note,.lp-footer){font-family:"Noto Sans Arabic",Tahoma,Arial,sans-serif;letter-spacing:normal}
:is(:lang(ar),:lang(ur),:lang(hi),:lang(bn)) :is(.lp-headline,.lp-cd-cap,.lp-btn,.lp-eyebrow,.lp-cd-label){line-height:1.45;letter-spacing:normal}
@media(max-width:560px){.lp-cd-cap{letter-spacing:normal;text-transform:none}}
.lp-form.is-loading .lp-btn{opacity:.7;cursor:progress}
.lp-form-msg{font-size:.92rem;min-height:0}
.lp-form-msg:empty{display:none}
.lp-form-msg.is-success{color:var(--lp-text);font-weight:600}
.lp-form-msg.is-success::before{content:"✓ ";color:var(--lp-accent)}
.lp-form-msg.is-error{color:#ef4444}
.lp-form-msg.is-pending{color:var(--lp-muted)}
.lp-form-note{font-size:.82rem;color:var(--lp-muted)}
.lp-aside .lp-form-row{flex-direction:column}.lp-aside .lp-form .lp-btn{width:100%}
@media (max-width:560px){.lp-form-row{flex-direction:column}.lp-form .lp-btn{width:100%}}

/* Contact, social, footer */
.lp-contact{list-style:none;display:flex;flex-wrap:wrap;gap:10px 24px;font-size:.95rem;color:var(--lp-muted)}
.lp-align-center .lp-contact{justify-content:center}
.lp-contact li,.lp-contact a{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:inherit}
.lp-contact a:hover{color:var(--lp-text)}
.lp-social{display:flex;flex-wrap:wrap;gap:10px}
.lp-align-center .lp-stack .lp-social{justify-content:center}
.lp-social a{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:${radius >= 16 ? "999px" : "var(--lp-r-control)"};border:1px solid var(--lp-line);background:var(--lp-surface-bg);color:var(--lp-text);transition:transform .15s ease,background-color .15s ease,color .15s ease}
.lp-social a:hover{transform:translateY(-2px);background:var(--lp-accent);color:var(--lp-accent-text);border-color:transparent}
.lp-header .lp-social a{width:36px;height:36px}
.lp-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding:22px clamp(20px,5vw,56px);font-size:.85rem;color:var(--lp-muted);border-top:1px solid var(--lp-line)}
.lp-align-center .lp-footer{justify-content:center;text-align:center;flex-direction:column}
.lp-footer nav{display:flex;flex-wrap:wrap;gap:8px 18px}
.lp-footer a{text-decoration:none}
.lp-footer a:hover{color:var(--lp-text);text-decoration:underline;text-underline-offset:3px}
.lp-footer .lp-social a{width:34px;height:34px}
.lp-credit a{font-weight:600}

/* Builder preview notices (never present in exports) */
.lp-notice{max-width:540px;width:100%;padding:12px 16px;border-radius:var(--lp-r-card);border:1.5px dashed ${rgba(text, 0.45)};background:${rgba(text, 0.05)};color:var(--lp-text);font-size:.85rem;text-align:start;line-height:1.5}
.lp-notice strong{display:block;margin-bottom:2px}

/* Entrance */
.lp-reveal>*{animation:lp-in .8s cubic-bezier(.2,.7,.2,1) both}
.lp-reveal>*:nth-child(2){animation-delay:.08s}.lp-reveal>*:nth-child(3){animation-delay:.16s}.lp-reveal>*:nth-child(4){animation-delay:.24s}.lp-reveal>*:nth-child(5){animation-delay:.32s}.lp-reveal>*:nth-child(n+6){animation-delay:.4s}
@keyframes lp-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
}
