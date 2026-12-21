"use client";

import { t } from "@/i18n";
import { CodeIcon, DownloadIcon, FileJsonIcon, ImageIcon, SearchIcon, UploadIcon } from "lucide-react";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useEditor } from "./editor-context";
import { Section } from "./section";
import { Callout, ColorField, ImageField, TextAreaField, TextField, ToggleField } from "./fields";
import { isValidEndpoint } from "@/lib/render";

export function SettingsPanel({ onExportJson, onImportJson }: { onExportJson: () => void; onImportJson: () => void }) {
  const { config, set } = useEditor();
  const seo = config.seo;
  const title = seo.title.trim() || config.brand.name || t("Coming soon");
  const description = seo.description.trim() || config.content.description.trim();
  const site = seo.siteUrl.trim();
  const siteOk = !site || isValidEndpoint(site);
  let host = "example.com";
  try {
    if (site && siteOk) host = new URL(site).host;
  } catch {
    /* keep default */
  }

  return (
    <Accordion multiple defaultValue={["seo", "favicon"]} className="pb-10">
      <Section value="seo" title="SEO & sharing" icon={<SearchIcon />}>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Search result preview</p>
          <p translate="no" className="mt-1 truncate text-xs text-emerald-700 dark:text-emerald-400">{host}</p>
          <p translate="no" className="truncate text-[15px] leading-snug text-blue-700 dark:text-blue-400">{title}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">{description ? <bdi translate="no">{description}</bdi> : "Add a meta description to control this snippet."}</p>
        </div>
        <TextField label="SEO title" value={seo.title} maxHint={60} onChange={(v) => set("seo", { title: v })} />
        <TextAreaField label="Meta description" rows={3} value={seo.description} maxHint={160} onChange={(v) => set("seo", { description: v })} hint="Falls back to the page description when empty." />
        <div className="grid grid-cols-[1fr_88px] gap-2">
          <TextField label="Site URL (canonical)" value={seo.siteUrl} placeholder="https://example.com" invalid={!siteOk} onChange={(v) => set("seo", { siteUrl: v })} />
          <TextField label="Language" value={seo.lang} placeholder="en" onChange={(v) => set("seo", { lang: v.trim().slice(0, 12) })} />
        </div>
        <ToggleField
          label="Hide from search engines"
          description="Adds noindex and a blocking robots.txt. Recommended for temporary maintenance or outage pages."
          checked={seo.noindex}
          onChange={(noindex) => set("seo", { noindex })}
        />
      </Section>

      <Section value="favicon" title="Favicon & browser" icon={<ImageIcon />}>
        <ImageField
          label="Favicon"
          asset={seo.favicon}
          onChange={(favicon) => set("seo", { favicon })}
          maxSize={256}
          accept="image/png,image/svg+xml,image/x-icon,.ico,image/webp"
          hint="PNG, SVG or ICO. Without one, a letter icon in your accent color is generated."
          previewClassName="size-12"
        />
        <ColorField label="Browser theme color" value={seo.themeColor} onChange={(themeColor) => set("seo", { themeColor })} />
      </Section>

      <Section value="code" title="Custom head code" icon={<CodeIcon />}>
        <TextAreaField
          label="Inserted before </head>"
          rows={6}
          mono
          value={seo.customHead}
          placeholder={'<script defer data-domain="example.com" src="https://plausible.io/js/script.js"></script>'}
          onChange={(customHead) => set("seo", { customHead })}
        />
        <Callout tone="info">Use this for analytics, verification meta tags or extra styles. It runs inside the sandboxed preview and in your exported page.</Callout>
      </Section>

      <Section value="project" title="Project file" icon={<FileJsonIcon />}>
        <p className="text-xs text-muted-foreground">
          Projects autosave to this browser. Export a project file to back it up, move it to another computer, or share it with a teammate.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal" onClick={onExportJson}>
            <DownloadIcon /> Export JSON
          </Button>
          <Button variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal" onClick={onImportJson}>
            <UploadIcon /> Import JSON
          </Button>
        </div>
      </Section>
    </Accordion>
  );
}
