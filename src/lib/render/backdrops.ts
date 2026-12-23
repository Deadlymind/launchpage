// What lies behind a page: a colour, a gradient or a photo, and on it one of
// eleven backdrops drawn with CSS alone. Each brings only its own rules.
import { blend, contrast, hexToRgb, rgba, rgbToHex, safeColor } from "../colour";
import type { AnimationKind, Design } from "../types";

/** A random number generator that always gives the same row, so a page does not change from one drawing to the next. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** The one colour that stands for the whole ground: under the sections below the first screen, and before a photo is there. */
export function groundOf(design: Design): string {
  const { background: ground } = design;
  if (ground.kind === "gradient") return safeColor(ground.gradientTo, "#000000");
  if (ground.kind === "image" && ground.image) return safeColor(ground.overlayOpacity >= 25 ? ground.overlayColor : ground.color, "#000000");
  return safeColor(ground.color, "#ffffff");
}

/** The third colour of the cut-out shapes: the accent, unless text on it would disappear. */
export function thirdColour(design: Design): string {
  const accent = safeColor(design.accentColor, "#111111");
  const reads = [design.textColor, design.mutedColor].every((ink) => contrast(hexToRgb(ink), hexToRgb(accent)) >= 4.5);
  return reads ? accent : rgbToHex(blend(hexToRgb(safeColor(design.animColor1, accent)), hexToRgb(safeColor(design.animColor2, accent)), 0.5));
}

const speedOf = (design: Design) => Math.max(0.2, Math.min(3, Number(design.animSpeed) || 1));

function bubbles(design: Design): string {
  const random = seeded(42);
  return Array.from({ length: 14 }, (_, at) => {
    const size = Math.round(24 + random() * 110);
    const lasts = (14 + random() * 16) / speedOf(design);
    const x = Math.round(random() * 100);
    const delay = -Math.round(random() * lasts * 10) / 10;
    return `<span style="--x:${x}%;--s:${size}px;--d:${lasts.toFixed(1)}s;--delay:${delay}s;--c:var(--lp-c${at % 2 ? 1 : 2})"></span>`;
  }).join("");
}

const inside: Record<AnimationKind, (design: Design) => string> = {
  none: () => "",
  aurora: () => "<span></span><span></span><span></span>",
  gradient: () => "",
  grid: () => '<div class="lp-grid-glow"></div><div class="lp-grid-plane"></div>',
  stars: () => "<i></i><i></i><i></i>",
  bubbles,
  waves: () => "<div></div><div></div><div></div>",
  rays: () => "<div></div>",
  stripes: () => "",
  dots: () => "<div></div>",
  shapes: () => "<i></i><i></i><i></i><i></i><i></i>",
  sun: () => "<div></div>",
};

export function backgroundHtml(design: Design, photo: boolean): string {
  const picture = photo ? '<div class="lp-bg-image"></div><div class="lp-bg-overlay"></div>' : "";
  const moving = design.animation === "none" ? "" : `<div class="lp-anim lp-${design.animation}">${inside[design.animation](design)}</div>`;
  return `<div class="lp-bg" aria-hidden="true"><div class="lp-bg-base"></div>${picture}${moving}</div>`;
}

function starShadows(count: number, random: () => number, one: string, other: string): string {
  return Array.from({ length: count }, () => `${Math.round(random() * 2000)}px ${Math.round(random() * 2000)}px ${random() > 0.5 ? one : other}`).join(",");
}

const wave = (colour: string, opacity: number): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 320' preserveAspectRatio='none'><path fill='${colour}' fill-opacity='${opacity}' d='M0,160 C240,230 480,230 720,160 C960,90 1200,90 1440,160 L1440,320 L0,320 Z'/></svg>`)}")`;

function rules(design: Design, one: string, other: string): Record<AnimationKind, string> {
  const lasts = (seconds: number) => `${(seconds / speedOf(design)).toFixed(1)}s`;
  const random = seeded(1337);
  return {
    none: "",
    aurora: `.lp-aurora span{position:absolute;width:60vmax;height:60vmax;border-radius:50%;filter:blur(90px)}
.lp-aurora span:nth-child(1){background:var(--lp-c1);top:-25vmax;left:-15vmax;animation:lp-drift-a ${lasts(22)} ease-in-out infinite alternate}
.lp-aurora span:nth-child(2){background:var(--lp-c2);bottom:-30vmax;right:-20vmax;animation:lp-drift-b ${lasts(26)} ease-in-out infinite alternate}
.lp-aurora span:nth-child(3){background:var(--lp-c1);opacity:.6;top:30%;left:45%;width:35vmax;height:35vmax;animation:lp-drift-c ${lasts(18)} ease-in-out infinite alternate}
@keyframes lp-drift-a{to{transform:translate(18vmax,12vmax) scale(1.15)}}
@keyframes lp-drift-b{to{transform:translate(-16vmax,-14vmax) scale(1.1)}}
@keyframes lp-drift-c{to{transform:translate(-22vmax,8vmax) scale(.85)}}`,
    gradient: `.lp-gradient{background:linear-gradient(120deg,var(--lp-c1),var(--lp-c2),var(--lp-c1),var(--lp-c2));background-size:300% 300%;animation:lp-shift ${lasts(16)} ease-in-out infinite alternate}
@keyframes lp-shift{from{background-position:0% 50%}to{background-position:100% 50%}}`,
    grid: `.lp-grid-plane{position:absolute;left:-50%;right:-50%;top:45%;bottom:-60%;transform-origin:50% 0;transform:perspective(520px) rotateX(62deg);background-image:linear-gradient(var(--lp-c1) 1px,transparent 1px),linear-gradient(90deg,var(--lp-c1) 1px,transparent 1px);background-size:56px 56px;animation:lp-grid ${lasts(3)} linear infinite;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 35%);mask-image:linear-gradient(to bottom,transparent,#000 35%)}
.lp-grid-glow{position:absolute;left:50%;top:38%;width:70vmax;height:28vmax;transform:translateX(-50%);background:radial-gradient(closest-side,var(--lp-c2),transparent);filter:blur(30px);opacity:.7}
@keyframes lp-grid{from{background-position:0 0}to{background-position:0 56px}}`,
    stars:
      design.animation === "stars"
        ? `.lp-stars i{position:absolute;top:0;left:0;border-radius:50%;background:transparent;animation:lp-stars linear infinite}
.lp-stars i::after{content:"";position:absolute;top:2000px;left:0;width:inherit;height:inherit;border-radius:50%;box-shadow:inherit}
.lp-stars i:nth-child(1){width:1px;height:1px;box-shadow:${starShadows(90, random, one, other)};animation-duration:${lasts(150)}}
.lp-stars i:nth-child(2){width:2px;height:2px;box-shadow:${starShadows(45, random, one, other)};animation-duration:${lasts(100)}}
.lp-stars i:nth-child(3){width:3px;height:3px;box-shadow:${starShadows(18, random, one, other)};animation-duration:${lasts(70)};opacity:.8}
@keyframes lp-stars{from{transform:translateY(0)}to{transform:translateY(-2000px)}}`
        : "",
    bubbles: `.lp-bubbles span{position:absolute;bottom:-160px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.55),var(--c) 60%);animation:lp-rise var(--d) linear infinite;animation-delay:var(--delay)}
@keyframes lp-rise{0%{transform:translate(0,0)}50%{transform:translate(30px,-60vh)}100%{transform:translate(-20px,-125vh)}}`,
    waves: `.lp-waves div{position:absolute;left:0;right:0;bottom:0;background-repeat:repeat-x;background-size:1440px 100%;animation:lp-wave linear infinite}
.lp-waves div:nth-child(1){height:42%;background-image:${wave(one, 1)};animation-duration:${lasts(44)}}
.lp-waves div:nth-child(2){height:31%;background-image:${wave(other, 1)};background-position-x:480px;animation-duration:${lasts(32)};animation-direction:reverse}
.lp-waves div:nth-child(3){height:19%;background-image:${wave(one, 1)};background-position-x:900px;animation-duration:${lasts(24)}}
@keyframes lp-wave{from{background-position-x:0}to{background-position-x:1440px}}`,
    rays: `.lp-rays{overflow:hidden}
.lp-rays div{position:absolute;left:50%;top:42%;width:260vmax;height:260vmax;margin:-130vmax 0 0 -130vmax;background:repeating-conic-gradient(var(--lp-c1) 0 7.5deg,var(--lp-c2) 7.5deg 15deg);animation:lp-turn ${lasts(240)} linear infinite}
@keyframes lp-turn{to{transform:rotate(360deg)}}`,
    stripes: `.lp-stripes{background:repeating-linear-gradient(-45deg,var(--lp-c1) 0 40px,var(--lp-c2) 40px 80px);background-size:113.137px 113.137px;animation:lp-slide ${lasts(9)} linear infinite}
@keyframes lp-slide{to{background-position:113.137px 0}}`,
    dots: `.lp-dots{background:radial-gradient(circle,var(--lp-c1) 1.6px,transparent 2.2px) 0 0/24px 24px}
.lp-dots div{position:absolute;inset:0;background:radial-gradient(circle,var(--lp-c2) 5.6px,transparent 6.2px) 0 0/24px 24px;-webkit-mask-image:linear-gradient(100deg,transparent 22%,#000 50%,transparent 78%);mask-image:linear-gradient(100deg,transparent 22%,#000 50%,transparent 78%);-webkit-mask-size:220% 100%;mask-size:220% 100%;-webkit-mask-position:30% 0;mask-position:30% 0;animation:lp-scan ${lasts(16)} ease-in-out infinite alternate}
@keyframes lp-scan{from{-webkit-mask-position:100% 0;mask-position:100% 0}to{-webkit-mask-position:0% 0;mask-position:0% 0}}`,
    shapes: `.lp-shapes i{position:absolute;display:block;animation:lp-sway ${lasts(11)} ease-in-out infinite alternate}
.lp-shapes i:nth-child(1){width:46vmin;height:46vmin;inset-inline-end:-9vmin;top:-11vmin;border-radius:50%;background:var(--lp-c1)}
.lp-shapes i:nth-child(2){width:38vmin;height:19vmin;inset-inline-end:16vmin;bottom:0;border-radius:19vmin 19vmin 0 0;background:var(--lp-c2);animation-duration:${lasts(17)}}
.lp-shapes i:nth-child(3){width:27vmin;height:50vmin;inset-inline-end:-2vmin;bottom:15vmin;border-start-start-radius:25vmin;border-end-start-radius:25vmin;background:${thirdColour(design)};animation-duration:${lasts(14)};animation-direction:alternate-reverse}
.lp-shapes i:nth-child(4){width:17vmin;height:17vmin;inset-inline-end:29vmin;top:29vmin;background:var(--lp-c2);clip-path:polygon(50% 0,100% 100%,0 100%);animation-duration:${lasts(13)}}
.lp-shapes i:nth-child(5){width:15vmin;height:15vmin;inset-inline-end:60vmin;bottom:-6vmin;border-radius:50%;background:var(--lp-c1);animation-duration:${lasts(19)}}
@media (max-width:900px){.lp-shapes i:nth-child(4){inset-inline-end:44vmin;top:9vmin}}
@keyframes lp-sway{from{transform:translate(0,0)}to{transform:translate(-1.6vmin,1.8vmin)}}`,
    sun: `.lp-sun div{position:absolute;left:50%;top:58%;width:84vmin;height:84vmin;margin-left:-42vmin;border-radius:50%;background:linear-gradient(var(--lp-c1),var(--lp-c2));animation:lp-up ${lasts(40)} ease-out both}
@keyframes lp-up{from{transform:translateY(16vh)}to{transform:none}}`,
  };
}

export function backgroundCss(design: Design, photo: string | undefined): string {
  const { background: ground } = design;
  const one = safeColor(design.animColor1, safeColor(design.accentColor, "#111111"));
  const other = safeColor(design.animColor2, one);
  const stops = [ground.gradientFrom, ...(ground.useVia ? [ground.gradientVia] : []), ground.gradientTo].map((stop) => safeColor(stop, "#000000")).join(",");
  const base =
    ground.kind !== "gradient"
      ? ""
      : ground.gradientRadial
        ? `.lp-bg-base{position:absolute;inset:0;background:radial-gradient(ellipse 120% 90% at 50% 0%,${stops})}`
        : `.lp-bg-base{position:absolute;inset:0;background:linear-gradient(${Math.round(Number(ground.gradientAngle) || 0)}deg,${stops})}`;
  const picture = photo
    ? `.lp-bg-image{position:absolute;inset:${ground.blur > 0 ? `-${ground.blur * 2}px` : "0"};background:url("${photo}") center/cover no-repeat${ground.blur > 0 ? `;filter:blur(${ground.blur}px)` : ""}}
.lp-bg-overlay{position:absolute;inset:0;background:${rgba(safeColor(ground.overlayColor, "#000000"), ground.overlayOpacity / 100)}}`
    : "";
  const moving = design.animation === "none" ? "" : `.lp-anim{position:absolute;inset:0;opacity:${(Math.max(0, Math.min(100, design.animOpacity)) / 100).toFixed(2)}}\n${rules(design, one, other)[design.animation]}`;
  return [".lp-bg{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}", base, picture, moving].filter(Boolean).join("\n");
}
