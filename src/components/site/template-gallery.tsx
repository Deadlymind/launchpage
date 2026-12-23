"use client";

import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { useRouter } from "next/navigation";
import { TemplateCard } from "@/components/templates/template-card";
import { TemplateThumb } from "@/components/preview/preview-frame";
import { TEMPLATES, configFromTemplate } from "@/lib/templates";
import { useMounted } from "@/hooks/use-client";
import { useMemo } from "react";

/** Live-rendered template thumbnails. Rendered client-side only (they show a real countdown). */
export function TemplateGallery({ limit }: { limit?: number }) {
  const mounted = useMounted();
  const router = useRouter();
  const list = limit ? TEMPLATES.slice(0, limit) : TEMPLATES;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((t) =>
        mounted ? (
          <TemplateCard key={t.id} template={t} onSelect={() => router.push(`/builder?template=${t.id}`)} />
        ) : (
          <div key={t.id} className="overflow-hidden rounded-xl border bg-card">
            <div className="aspect-[16/10] w-full" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
            <div className="border-t p-3">
              <p className="text-sm font-semibold">{t.name}</p>
              <p className="line-clamp-1 text-xs text-muted-foreground">{t.description}</p>
            </div>
          </div>
        ),
      )}
    </div>
  );
}

// Keep word order, spacing and final punctuation in the complete translated heading.
export function HomeHeadline() {
  useLocale();
  const headline = t("Coming soon pages that look launch-ready.");
  const accent = t("launch-ready");
  const start = headline.lastIndexOf(accent);
  return (
    <span translate="no">
      {start < 0 ? headline : (
        <>
          {headline.slice(0, start)}
          <span className="bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 bg-clip-text text-transparent">{accent}</span>
          {headline.slice(start + accent.length)}
        </>
      )}
    </span>
  );
}

export function ExampleFiles() {
  useLocale();
  return (
    <pre dir="ltr" className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
      {`website/
  index.html
  assets/
    css/styles.css
    js/main.js
    images/logo.svg
    images/background.webp
    fonts/brand-display.woff2
  favicon.png
  robots.txt
README.md               ← ${t("deploy guide")}
launchpage-project.json ← ${t("re-import to edit")}`}
    </pre>
  );
}

export function HeroPreview() {
  const mounted = useMounted();
  return (
    <div className="relative">
      <div className="absolute -inset-x-10 -inset-y-8 -z-10 rounded-[3rem] bg-gradient-to-tr from-primary/25 via-fuchsia-500/15 to-amber-400/20 blur-3xl" />
      <div className="overflow-hidden rounded-xl border bg-card shadow-2xl">
        <div className="flex items-center gap-1.5 border-b bg-muted/60 px-3 py-2">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ms-3 flex-1 truncate rounded-md bg-background px-2 py-0.5 text-[11px] text-muted-foreground"><bdi>orbit.app</bdi> — <span>Launching soon</span></span>
        </div>
        {mounted ? <HeroThumb /> : <div className="aspect-[16/10] w-full bg-gradient-to-br from-violet-950 to-black" />}
      </div>
    </div>
  );
}

function HeroThumb() {
  const config = useMemo(() => {
    const c = configFromTemplate("product-launch");
    c.form.endpoint = "https://example.com/subscribe";
    return c;
  }, []);
  return <TemplateThumb config={config} />;
}
