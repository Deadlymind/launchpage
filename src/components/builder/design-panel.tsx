"use client";

import { t } from "@/i18n";
import { useRef } from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  ColumnsIcon,
  LayoutTemplateIcon,
  PaletteIcon,
  PanelTopIcon,
  SparklesIcon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  UploadIcon,
  WallpaperIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useEditor } from "./editor-context";
import { Section } from "./section";
import { ColorField, Field, ImageField, NativeSelect, Segmented, SliderField, ToggleField } from "./fields";
import { getTemplate } from "@/lib/templates";
import { CUSTOM_FONT_PREFIX, FONTS } from "@/lib/fonts";
import { readFont } from "@/lib/assets";
import type { AnimationKind, PageConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

const ANIMATIONS: { value: AnimationKind; label: string }[] = [
  { value: "none", label: "None" },
  { value: "aurora", label: "Aurora" },
  { value: "gradient", label: "Gradient flow" },
  { value: "grid", label: "Retro grid" },
  { value: "stars", label: "Starfield" },
  { value: "bubbles", label: "Bubbles" },
  { value: "waves", label: "Waves" },
];

const PALETTES: { name: string; bg: string; text: string; muted: string; accent: string; accentText: string; surface: string }[] = [
  { name: "Paper", bg: "#fafaf9", text: "#18181b", muted: "#71717a", accent: "#18181b", accentText: "#ffffff", surface: "#18181b" },
  { name: "Midnight", bg: "#0b1020", text: "#e6edf7", muted: "#8b9bb4", accent: "#22d3ee", accentText: "#021014", surface: "#ffffff" },
  { name: "Ocean", bg: "#eff6ff", text: "#0c1a3a", muted: "#475569", accent: "#2563eb", accentText: "#ffffff", surface: "#ffffff" },
  { name: "Forest", bg: "#0f1f17", text: "#ecfdf5", muted: "#9cc5b0", accent: "#34d399", accentText: "#052e1c", surface: "#ffffff" },
  { name: "Sunset", bg: "#fff7ed", text: "#431407", muted: "#9a3412", accent: "#ea580c", accentText: "#ffffff", surface: "#ffffff" },
  { name: "Rose", bg: "#fff1f2", text: "#4c0519", muted: "#9f1239", accent: "#e11d48", accentText: "#ffffff", surface: "#ffffff" },
  { name: "Gold", bg: "#0c0a09", text: "#f5f0e6", muted: "#b5aca0", accent: "#c8a96a", accentText: "#0c0a09", surface: "#c8a96a" },
  { name: "Grape", bg: "#14061f", text: "#faf5ff", muted: "#c4b5fd", accent: "#c084fc", accentText: "#1a0533", surface: "#ffffff" },
];

export function DesignPanel({ onBrowseTemplates }: { onBrowseTemplates: () => void }) {
  const { config, set, setBackground, update } = useEditor();
  const d = config.design;
  const bg = d.background;
  const template = getTemplate(config.templateId);
  const fontInput = useRef<HTMLInputElement>(null);

  const setDesign = (patch: Partial<PageConfig["design"]>) => set("design", patch);

  async function uploadFont(file: File | undefined) {
    if (!file) return;
    try {
      const font = await readFont(file);
      update((c) => {
        // Brand-Regular and Brand-Bold both read as "Brand"; two fonts with one family name would
        // replace each other in the page, so a second one is numbered.
        const taken = new Set(c.design.customFonts.map((f) => f.family.toLowerCase()));
        let family = font.family;
        for (let n = 2; taken.has(family.toLowerCase()); n++) family = `${font.family} ${n}`;
        return {
          ...c,
          design: {
            ...c.design,
            customFonts: [...c.design.customFonts, { ...font, family }],
            headingFont: `${CUSTOM_FONT_PREFIX}${font.id}`,
          },
        };
      });
      toast.success(<span translate="no">{t("Font “{name}” added", { name: font.family })}</span>, { description: "Applied to headings. It will be bundled into your export." });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read font");
    } finally {
      if (fontInput.current) fontInput.current.value = "";
    }
  }

  const fontOptions = (
    <>
      {d.customFonts.length > 0 && (
        <optgroup label="Uploaded">
          {d.customFonts.map((f) => (
            <option translate="no" key={f.id} value={`${CUSTOM_FONT_PREFIX}${f.id}`}>
              {f.family}
            </option>
          ))}
        </optgroup>
      )}
      {(["sans", "serif", "display", "mono"] as const).map((cat) => (
        <optgroup key={cat} label={{ sans: "Sans serif", serif: "Serif", display: "Display", mono: "Monospace" }[cat]}>
          {FONTS.filter((f) => f.category === cat).map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );

  return (
    <Accordion multiple defaultValue={["template", "layout", "background", "colors"]} className="pb-10">
      <Section value="template" title="Template" icon={<LayoutTemplateIcon />}>
        <div className="flex items-center gap-3 rounded-lg border p-2.5">
          <div className="flex h-9 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
            {template.swatch.map((c) => (
              <span key={c} className="w-3" style={{ background: c }} />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{template.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{template.description}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onBrowseTemplates}>
          <LayoutTemplateIcon /> Browse all templates
        </Button>
      </Section>

      <Section value="layout" title="Layout & components" icon={<PanelTopIcon />}>
        <Field label="Layout">
          <Segmented
            ariaLabel="Layout"
            value={d.layout}
            onChange={(layout) => setDesign({ layout })}
            options={[
              { value: "centered", label: "Centered", icon: <AlignCenterIcon className="size-4" /> },
              { value: "left", label: "Left", icon: <AlignLeftIcon className="size-4" /> },
              { value: "split", label: "Split", icon: <ColumnsIcon className="size-4" /> },
              { value: "card", label: "Card", icon: <SquareIcon className="size-4" /> },
            ]}
          />
        </Field>
        <Field label="Surfaces (cards, inputs, timer)">
          <Segmented
            ariaLabel="Surface style"
            value={d.surfaceStyle}
            onChange={(surfaceStyle) => setDesign({ surfaceStyle })}
            options={[
              { value: "glass", label: "Glass" },
              { value: "solid", label: "Solid" },
              { value: "outline", label: "Outline" },
              { value: "none", label: "None" },
            ]}
          />
        </Field>
        <Field label="Countdown style">
          <Segmented
            ariaLabel="Countdown style"
            value={d.countdownStyle}
            onChange={(countdownStyle) => setDesign({ countdownStyle })}
            options={[
              { value: "boxes", label: "Boxes" },
              { value: "minimal", label: "Minimal" },
              { value: "outline", label: "Outline" },
            ]}
          />
        </Field>
        <SliderField label="Corner radius" value={d.radius} min={0} max={32} unit="px" onChange={(radius) => setDesign({ radius })} />
      </Section>

      <Section value="background" title="Background" icon={<WallpaperIcon />}>
        <Segmented
          ariaLabel="Background type"
          value={bg.kind}
          onChange={(kind) => setBackground({ kind })}
          options={[
            { value: "solid", label: "Solid" },
            { value: "gradient", label: "Gradient" },
            { value: "image", label: "Image" },
          ]}
        />
        {bg.kind === "solid" && <ColorField label="Background color" value={bg.color} onChange={(color) => setBackground({ color })} />}
        {bg.kind === "gradient" && (
          <>
            <div
              className="h-12 rounded-lg ring-1 ring-border"
              style={{
                background: bg.gradientRadial
                  ? `radial-gradient(ellipse 120% 90% at 50% 0%, ${bg.gradientFrom}, ${bg.useVia ? bg.gradientVia + ", " : ""}${bg.gradientTo})`
                  : `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientFrom}, ${bg.useVia ? bg.gradientVia + ", " : ""}${bg.gradientTo})`,
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="From" value={bg.gradientFrom} onChange={(gradientFrom) => setBackground({ gradientFrom })} />
              <ColorField label="To" value={bg.gradientTo} onChange={(gradientTo) => setBackground({ gradientTo })} />
            </div>
            <ToggleField label="Middle color" checked={bg.useVia} onChange={(useVia) => setBackground({ useVia })} />
            {bg.useVia && <ColorField label="Via" value={bg.gradientVia} onChange={(gradientVia) => setBackground({ gradientVia })} />}
            <ToggleField label="Radial (spotlight from top)" checked={bg.gradientRadial} onChange={(gradientRadial) => setBackground({ gradientRadial })} />
            {!bg.gradientRadial && (
              <SliderField label="Angle" value={bg.gradientAngle} min={0} max={360} unit="°" onChange={(gradientAngle) => setBackground({ gradientAngle })} />
            )}
          </>
        )}
        {bg.kind === "image" && (
          <>
            <ImageField
              label="Background image"
              asset={bg.image}
              onChange={(image) => setBackground({ image })}
              maxSize={2400}
              accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
              hint="Large photos are resized to 2400px and compressed. Bundled into the ZIP."
            />
            <ColorField label="Fallback color" value={bg.color} onChange={(color) => setBackground({ color })} />
            <ColorField label="Overlay color" value={bg.overlayColor} onChange={(overlayColor) => setBackground({ overlayColor })} />
            <SliderField label="Overlay opacity" value={bg.overlayOpacity} min={0} max={95} unit="%" onChange={(overlayOpacity) => setBackground({ overlayOpacity })} />
            <SliderField label="Blur" value={bg.blur} min={0} max={24} unit="px" onChange={(blur) => setBackground({ blur })} />
          </>
        )}
      </Section>

      <Section value="animation" title="Animated background" icon={<SparklesIcon />}>
        <div className="grid grid-cols-4 gap-1.5">
          {ANIMATIONS.map((a) => (
            <button
              key={a.value}
              type="button"
              aria-pressed={d.animation === a.value}
              onClick={() => setDesign({ animation: a.value })}
              className={cn(
                "rounded-lg border px-1 py-2 text-[11px] font-medium transition-colors hover:bg-muted",
                d.animation === a.value && "border-primary bg-primary/5 text-primary ring-1 ring-primary/30",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
        {d.animation !== "none" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Color 1" value={d.animColor1} onChange={(animColor1) => setDesign({ animColor1 })} />
              <ColorField label="Color 2" value={d.animColor2} onChange={(animColor2) => setDesign({ animColor2 })} />
            </div>
            <SliderField label="Intensity" value={d.animOpacity} min={5} max={100} unit="%" onChange={(animOpacity) => setDesign({ animOpacity })} />
            <SliderField label="Speed" value={d.animSpeed} min={0.2} max={3} step={0.1} format={(v) => `${v.toFixed(1)}×`} onChange={(animSpeed) => setDesign({ animSpeed })} />
            <p className="text-[11px] text-muted-foreground">Pure CSS. Automatically disabled for visitors who prefer reduced motion.</p>
          </>
        )}
      </Section>

      <Section value="colors" title="Colors" icon={<PaletteIcon />}>
        <Field label="Quick palettes">
          <div className="grid grid-cols-4 gap-1.5">
            {PALETTES.map((p) => (
              <button
                key={p.name}
                type="button"
                title={p.name}
                onClick={() =>
                  update((c) => ({
                    ...c,
                    design: {
                      ...c.design,
                      textColor: p.text,
                      mutedColor: p.muted,
                      accentColor: p.accent,
                      accentTextColor: p.accentText,
                      surfaceColor: p.surface,
                      background: c.design.background.kind === "image" ? c.design.background : { ...c.design.background, kind: "solid", color: p.bg },
                    },
                  }))
                }
                className="group overflow-hidden rounded-lg border text-start transition-shadow hover:ring-2 hover:ring-primary/40"
              >
                <div className="flex h-7" style={{ background: p.bg }}>
                  <span className="m-auto size-3 rounded-full" style={{ background: p.accent }} />
                </div>
                <div className="truncate px-1.5 py-0.5 text-[10px] font-medium">{p.name}</div>
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <ColorField label="Text" value={d.textColor} onChange={(textColor) => setDesign({ textColor })} />
          <ColorField label="Muted text" value={d.mutedColor} onChange={(mutedColor) => setDesign({ mutedColor })} />
          <ColorField label="Accent" value={d.accentColor} onChange={(accentColor) => setDesign({ accentColor })} />
          <ColorField label="Text on accent" value={d.accentTextColor} onChange={(accentTextColor) => setDesign({ accentTextColor })} />
          <ColorField label="Surface" value={d.surfaceColor} onChange={(surfaceColor) => setDesign({ surfaceColor })} />
        </div>
        <SliderField label="Surface opacity" value={d.surfaceOpacity} min={0} max={100} unit="%" onChange={(surfaceOpacity) => setDesign({ surfaceOpacity })} />
      </Section>

      <Section value="type" title="Typography" icon={<TypeIcon />}>
        <Field label="Heading font">
          <NativeSelect aria-label="Heading font" value={d.headingFont} onChange={(headingFont) => setDesign({ headingFont })}>
            {fontOptions}
          </NativeSelect>
        </Field>
        <Field label="Body font">
          <NativeSelect aria-label="Body font" value={d.bodyFont} onChange={(bodyFont) => setDesign({ bodyFont })}>
            {fontOptions}
          </NativeSelect>
        </Field>
        <Field label="Heading weight">
          <Segmented
            ariaLabel="Heading weight"
            value={String(d.headingWeight)}
            onChange={(w) => setDesign({ headingWeight: Number(w) })}
            options={["400", "500", "600", "700", "800"].map((w) => ({ value: w, label: w }))}
          />
        </Field>
        <Field label="Headline size">
          <Segmented
            ariaLabel="Headline size"
            value={d.headlineScale}
            onChange={(headlineScale) => setDesign({ headlineScale })}
            options={[
              { value: "sm", label: "S" },
              { value: "md", label: "M" },
              { value: "lg", label: "L" },
              { value: "xl", label: "XL" },
            ]}
          />
        </Field>
        <ToggleField label="Uppercase headline" checked={d.headingUppercase} onChange={(headingUppercase) => setDesign({ headingUppercase })} />
        <Field label="Custom fonts" hint="Upload .woff2, .woff, .ttf or .otf. Files are bundled with your export — make sure your license allows web use.">
          <div className="grid gap-1.5">
            {d.customFonts.map((f) => (
              <div key={f.id} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5">
                <span translate="no" className="min-w-0 flex-1 truncate text-xs font-medium">{f.family}</span>
                <span translate="no" className="truncate text-[10px] text-muted-foreground">{f.name}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  translate="no" aria-label={t("Remove {name}", { name: f.family })}
                  onClick={() =>
                    update((c) => {
                      const key = `${CUSTOM_FONT_PREFIX}${f.id}`;
                      return {
                        ...c,
                        design: {
                          ...c.design,
                          customFonts: c.design.customFonts.filter((x) => x.id !== f.id),
                          headingFont: c.design.headingFont === key ? "inter" : c.design.headingFont,
                          bodyFont: c.design.bodyFont === key ? "inter" : c.design.bodyFont,
                        },
                      };
                    })
                  }
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="border-dashed" onClick={() => fontInput.current?.click()}>
              <UploadIcon /> Upload font file
            </Button>
            <input ref={fontInput} type="file" accept=".woff2,.woff,.ttf,.otf" className="hidden" onChange={(e) => void uploadFont(e.target.files?.[0])} />
          </div>
        </Field>
      </Section>
    </Accordion>
  );
}
