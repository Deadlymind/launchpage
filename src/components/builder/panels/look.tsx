"use client";
// How the page looks: template, colours, typefaces, background and layout.
import { Lock, LockOpen, Shuffle, Trash2, Upload } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { readFont } from "@/lib/assets";
import { CUSTOM_FONT_PREFIX, FONTS, getFont } from "@/lib/fonts";
import { behindPage, type Ink, legible, pairsOf, ratioText } from "@/lib/legibility";
import { LIMITS } from "@/lib/normalize";
import { applyPalette, type Locks, NO_LOCKS, PALETTES, shuffle } from "@/lib/shuffle";
import { dressedAs, type Template, TEMPLATES } from "@/lib/templates";
import { type AnimationKind, type BackgroundKind, BACKDROPS, FRAMES, type FrameKind, type HeadlineScale, type LayoutKind, LAYOUTS, SURFACE_STYLES, type SurfaceStyle } from "@/lib/types";
import { POSTER } from "@/lib/render/still";
import { useLocale } from "@/use-locale";
import { useDesk, useSet } from "../desk";
import { Amount, Choice, Colour, Field, Note, Switch } from "../fields";
import { PictureField } from "../picture-field";
import { BackdropPicture, PagePicture, Picture } from "../pictures";

export function TemplatePanel() {
  useLocale();
  const desk = useDesk();
  const { doc, edit, keep, photo } = desk;
  const [everything, setEverything] = useState(false);
  const [locks, setLocks] = useState<Locks>(NO_LOCKS);
  const seed = useRef(0);
  const later = useDeferredValue(doc);
  const pages = useMemo(() => TEMPLATES.map((template) => ({ template, config: dressedAs(later, template, everything).config })), [later, everything]);

  const use = (template: Template) => {
    void keep("before", t(template.name));
    edit(() => dressedAs(doc, template, everything));
  };
  const again = () => {
    seed.current ||= Date.now() % 1_000_000;
    seed.current += 1;
    edit((config) => shuffle(config, seed.current, locks, photo));
  };
  const lockNames = { colours: "Colours", type: "Typefaces", layout: "Layout" } as const;
  return (
    <>
      <div className="shuffle">
        <button type="button" className="btn btn-main btn-wide" onClick={again}>
          <Shuffle size={20} aria-hidden="true" />
          <span>Shuffle the style</span>
        </button>
        <fieldset>
          <legend>Keep</legend>
          {(Object.keys(lockNames) as (keyof Locks)[]).map((key) => {
            const Sign = locks[key] ? Lock : LockOpen;
            return (
              <label key={key} className="chip">
                <input type="checkbox" className="unseen" checked={locks[key]} onChange={(event) => setLocks({ ...locks, [key]: event.target.checked })} />
                <Sign size={15} aria-hidden="true" />
                <span>{t(lockNames[key])}</span>
              </label>
            );
          })}
        </fieldset>
        <p className="hint">Every style that comes up can be read: weak colours are thrown away before you see them.</p>
      </div>
      <Switch label="Also replace text with the template's sample content" checked={everything} onChange={setEverything} hint="Your uploads, sections, links and settings stay as they are." />
      <ul className="posters-small">
        {pages.map(({ template, config }) => (
          <li key={template.id}>
            <button type="button" aria-pressed={doc.config.templateId === template.id} onClick={() => use(template)}>
              <Picture config={config} sheet={POSTER} />
              <span>{t(template.name)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ColoursPanel() {
  useLocale();
  const { config, edit, photo } = useDesk();
  const set = useSet("design");
  const { design } = config;
  const pairs = useMemo(() => pairsOf(config, photo), [config, photo]);
  const better = useMemo(() => (pairs.some((pair) => pair.ratio < pair.wanted) ? legible(config, photo) : null), [pairs, config, photo]);
  const ratioOf = (ink: Ink) => {
    const pair = pairs.filter((one) => one.ink === ink).sort((a, b) => a.ratio / a.wanted - b.ratio / b.wanted)[0];
    if (!pair) return undefined;
    const ratio = `${ratioText(pair.ratio, pair.wanted)} : 1`;
    return <span className={pair.ratio < pair.wanted ? "num hint-bad" : "num quiet"}>{pair.ratio < pair.wanted ? t("{ratio}, hard to read", { ratio }) : ratio}</span>;
  };
  return (
    <>
      <fieldset className="palettes">
        <legend>Quick palettes</legend>
        <div>
          {PALETTES.map((palette) => (
            <button key={palette.name} type="button" onClick={() => edit((now) => applyPalette(now, palette))}>
              <span style={{ background: palette.ground, color: palette.text }} aria-hidden="true" translate="no">
                Aa <i style={{ background: palette.accent }} />
              </span>
              {t(palette.name)}
            </button>
          ))}
        </div>
      </fieldset>
      <Colour label="Text" place="design.textColor" value={design.textColor} side={ratioOf("textColor")} onChange={(textColor) => set({ textColor })} />
      <Colour label="Muted text" place="design.mutedColor" value={design.mutedColor} side={ratioOf("mutedColor")} onChange={(mutedColor) => set({ mutedColor })} />
      <Colour label="Accent" place="design.accentColor" value={design.accentColor} side={ratioOf("accentColor")} onChange={(accentColor) => set({ accentColor })} />
      <Colour label="Text on accent" place="design.accentTextColor" value={design.accentTextColor} side={ratioOf("accentTextColor")} onChange={(accentTextColor) => set({ accentTextColor })} />
      {better ? (
        <Note tone="warn">
          <p>Some text is hard to read</p>
          <button type="button" className="btn" onClick={() => set(better)}>
            Use the nearest readable colour
          </button>
        </Note>
      ) : null}
      <Colour label="Surface" value={design.surfaceColor} onChange={(surfaceColor) => set({ surfaceColor })} hint={t("Behind cards, fields and the countdown.")} />
      <Amount label="Surface opacity" value={design.surfaceOpacity} min={0} max={100} unit="%" onChange={(surfaceOpacity) => set({ surfaceOpacity })} />
    </>
  );
}

const kinds = [
  { id: "sans", label: "Sans serif" },
  { id: "serif", label: "Serif" },
  { id: "display", label: "Display" },
  { id: "mono", label: "Monospace" },
] as const;

export function TypePanel() {
  useLocale();
  const { config, edit } = useDesk();
  const set = useSet("design");
  const { design } = config;
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const font = await readFont(file);
      edit((now) => {
        // Two files of one family would replace each other on the page, so the second gets a number.
        const taken = new Set(now.design.customFonts.map((one) => one.family.toLowerCase()));
        let { family } = font;
        for (let next = 2; taken.has(family.toLowerCase()); next += 1) family = `${font.family} ${next}`;
        return { ...now, design: { ...now.design, customFonts: [...now.design.customFonts, { ...font, family }], headingFont: CUSTOM_FONT_PREFIX + font.id } };
      });
      toast.success(t("Font “{name}” added", { name: font.family }), { description: t("Applied to headings. It will be bundled into your export.") });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not read font"));
    }
  };
  const remove = (id: string) =>
    edit((now) => {
      const key = CUSTOM_FONT_PREFIX + id;
      const { headingFont, bodyFont, customFonts } = now.design;
      return { ...now, design: { ...now.design, customFonts: customFonts.filter((one) => one.id !== id), headingFont: headingFont === key ? "inter" : headingFont, bodyFont: bodyFont === key ? "inter" : bodyFont } };
    });
  const own = design.customFonts.map((font) => ({ value: CUSTOM_FONT_PREFIX + font.id, label: font.family }));
  const select = (label: string, value: string, change: (id: string) => void, place: string) => (
    <Field label={label} id={place}>
      <select id={place} data-place={place} translate="no" value={value} onChange={(event) => change(event.target.value)}>
        {own.length ? (
          <optgroup label={t("Uploaded")}>
            {own.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </optgroup>
        ) : null}
        {kinds.map(({ id, label: kind }) => (
          <optgroup key={id} label={t(kind)}>
            {FONTS.filter((font) => font.category === id).map((font) => (
              <option key={font.id} value={font.id}>
                {font.family ? font.label : t(font.label)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </Field>
  );
  const heading = design.headingFont.startsWith(CUSTOM_FONT_PREFIX) ? null : getFont(design.headingFont);
  const weights = heading ? heading.weights : [400, 500, 600, 700, 800];
  return (
    <>
      <fieldset className="faces">
        <legend>Heading font</legend>
        <div>
          {[...own.map((font) => ({ id: font.value, label: font.label, stack: `"${font.label}"` })), ...FONTS].map((font) => (
            <label key={font.id}>
              <input type="radio" name="heading-font" className="unseen" checked={design.headingFont === font.id} onChange={() => set({ headingFont: font.id })} />
              <span translate="no" style={{ fontFamily: font.stack }}>
                {"family" in font && !font.family ? t(font.label) : font.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {select("Body font", design.bodyFont, (bodyFont) => set({ bodyFont }), "design.bodyFont")}
      <Choice
        label="Heading weight"
        value={String(weights.includes(design.headingWeight) ? design.headingWeight : [...weights].sort((a, b) => Math.abs(a - design.headingWeight) - Math.abs(b - design.headingWeight))[0])}
        onChange={(weight) => set({ headingWeight: Number(weight) })}
        options={weights.map((weight) => ({ value: String(weight), label: String(weight) }))}
        hint={weights.length === 1 ? t("This typeface has one weight.") : undefined}
      />
      <Choice<HeadlineScale>
        label="Headline size"
        value={design.headlineScale}
        onChange={(headlineScale) => set({ headlineScale })}
        options={[
          { value: "sm", label: "S" },
          { value: "md", label: "M" },
          { value: "lg", label: "L" },
          { value: "xl", label: "XL" },
          { value: "fit", label: "As large as it goes" },
        ]}
      />
      <Switch label="Uppercase headline" checked={design.headingUppercase} onChange={(headingUppercase) => set({ headingUppercase })} />
      <Field label="Your own fonts" hint={t("Upload .woff2, .woff, .ttf or .otf. Files are bundled with your export — make sure your license allows web use.")}>
        <ul className="files">
          {design.customFonts.map((font) => (
            <li key={font.id}>
              <span data-user-content="">
                <bdi>{font.family}</bdi>
              </span>
              <button type="button" className="icon-button" aria-label={t("Remove {name}", { name: font.family })} title={t("Remove")} onClick={() => remove(font.id)}>
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-wide" disabled={design.customFonts.length >= LIMITS.fonts} onClick={() => input.current?.click()}>
          <Upload size={18} aria-hidden="true" />
          <span>Upload font file</span>
        </button>
        <input ref={input} type="file" hidden accept=".woff2,.woff,.ttf,.otf" onChange={(event) => (void upload(event.target.files?.[0]), (event.target.value = ""))} />
      </Field>
    </>
  );
}

const BACKDROP_NAMES: Record<AnimationKind, string> = {
  none: "None",
  aurora: "Aurora",
  gradient: "Gradient flow",
  grid: "Retro grid",
  stars: "Starfield",
  bubbles: "Bubbles",
  waves: "Waves",
  rays: "Rays",
  stripes: "Stripes",
  dots: "Dots",
  shapes: "Paper shapes",
  sun: "Rising sun",
};

export function BackgroundPanel() {
  useLocale();
  const { config, edit } = useDesk();
  const design = useSet("design");
  const { background, animation, animColor1, animColor2, animOpacity, animSpeed } = config.design;
  const set = (values: Partial<typeof background>) => edit((now) => ({ ...now, design: { ...now.design, background: { ...now.design.background, ...values } } }), `background.${Object.keys(values).join()}`);
  return (
    <>
      <Choice<BackgroundKind>
        label="Background type"
        value={background.kind}
        onChange={(kind) => set({ kind })}
        options={[
          { value: "solid", label: "Solid" },
          { value: "gradient", label: "Gradient" },
          { value: "image", label: "Image" },
        ]}
      />
      {background.kind === "solid" ? <Colour label="Background colour" value={background.color} onChange={(color) => set({ color })} /> : null}
      {background.kind === "gradient" ? (
        <>
          <Colour label="From" value={background.gradientFrom} onChange={(gradientFrom) => set({ gradientFrom })} />
          <Switch label="Middle colour" checked={background.useVia} onChange={(useVia) => set({ useVia })} />
          {background.useVia ? <Colour label="Via" value={background.gradientVia} onChange={(gradientVia) => set({ gradientVia })} /> : null}
          <Colour label="To" value={background.gradientTo} onChange={(gradientTo) => set({ gradientTo })} />
          <Switch label="Radial (spotlight from top)" checked={background.gradientRadial} onChange={(gradientRadial) => set({ gradientRadial })} />
          {background.gradientRadial ? null : <Amount label="Angle" value={background.gradientAngle} min={0} max={360} unit="°" onChange={(gradientAngle) => set({ gradientAngle })} />}
        </>
      ) : null}
      {background.kind === "image" ? (
        <>
          <PictureField label="Background image" asset={background.image} most={2400} onChange={(image) => (image ? void behindPage(image).then((change) => edit(change)) : set({ image }))} hint={t("Large photos are resized to 2400px and compressed. Bundled into the ZIP.")} />
          <Colour label="Colour over the photo" value={background.overlayColor} onChange={(overlayColor) => set({ overlayColor })} />
          <Amount label="How much of it" place="background.overlayOpacity" value={background.overlayOpacity} min={0} max={100} unit="%" onChange={(overlayOpacity) => set({ overlayOpacity })} />
          <Amount label="Blur" value={background.blur} min={0} max={24} unit="px" onChange={(blur) => set({ blur })} />
          <Colour label="Colour until the photo has loaded" value={background.color} onChange={(color) => set({ color })} />
        </>
      ) : null}
      <Choice<AnimationKind> label="Pattern" look="pictures" value={animation} onChange={(kind) => design({ animation: kind })} options={BACKDROPS.map((kind) => ({ value: kind, label: BACKDROP_NAMES[kind], picture: <BackdropPicture kind={kind} /> }))} />
      {animation === "none" ? null : (
        <>
          <Colour label="First colour" value={animColor1} onChange={(value) => design({ animColor1: value })} />
          <Colour label="Second colour" value={animColor2} onChange={(value) => design({ animColor2: value })} />
          <Amount label="Intensity" value={animOpacity} min={5} max={100} unit="%" onChange={(value) => design({ animOpacity: value })} />
          <Amount label="Speed" value={animSpeed} min={0.2} max={3} step={0.1} unit="×" onChange={(value) => design({ animSpeed: value })} />
          <p className="hint">Pure CSS. Automatically disabled for visitors who prefer reduced motion.</p>
        </>
      )}
    </>
  );
}

const LAYOUT_NAMES: Record<LayoutKind, string> = { centered: "Centered", left: "Left", split: "Split", card: "Card", poster: "Poster", halves: "Two halves" };
const FRAME_NAMES: Record<FrameKind, string> = { none: "None", line: "Line", double: "Double line", hazard: "Hazard tape" };
const SURFACE_NAMES: Record<SurfaceStyle, string> = { glass: "Glass", solid: "Solid", outline: "Outline", none: "None" };

export function LayoutPanel() {
  useLocale();
  const { config } = useDesk();
  const set = useSet("design");
  const { layout, frame, surfaceStyle, radius } = config.design;
  return (
    <>
      <Choice<LayoutKind> label="Layout" look="wide" value={layout} onChange={(kind) => set({ layout: kind })} options={LAYOUTS.map((kind) => ({ value: kind, label: LAYOUT_NAMES[kind], picture: <PagePicture design={{ layout: kind }} /> }))} />
      <Choice<FrameKind> label="Frame" look="wide" value={frame} onChange={(kind) => set({ frame: kind })} options={FRAMES.map((kind) => ({ value: kind, label: FRAME_NAMES[kind], picture: <PagePicture design={{ frame: kind }} /> }))} />
      <Choice<SurfaceStyle> label="Surfaces (cards, inputs, timer)" value={surfaceStyle} onChange={(kind) => set({ surfaceStyle: kind })} options={SURFACE_STYLES.map((kind) => ({ value: kind, label: SURFACE_NAMES[kind] }))} />
      <Amount label="Corner radius" value={radius} min={0} max={32} unit="px" onChange={(value) => set({ radius: value })} />
    </>
  );
}
