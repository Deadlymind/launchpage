"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { PAGE_TYPES } from "@/lib/defaults";
import { useFonts, useMounted } from "@/lib/hooks";
import { POSTER, renderStill } from "@/lib/render/still";
import { fontsReady, measureWith } from "@/lib/share";
import { docFromTemplate, TEMPLATES } from "@/lib/templates";
import type { PageType } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { Still, useRunning } from "../still";

/** The moment the pictures are drawn for when the site is built. */
const FIRST_NOW = Date.UTC(2031, 0, 1, 10, 17, 48);

/** All templates as posters. A click on one opens it in the builder. */
export function TemplateWall() {
  const lang = useLocale();
  const mounted = useMounted();
  const fonts = useFonts();
  const root = useRef<HTMLDivElement>(null);
  const [type, setType] = useState<PageType | "all">("all");

  const pages = useMemo(() => {
    void lang; // The sample texts follow the language.
    return TEMPLATES.map((template) => {
      const { config } = docFromTemplate(template.id, mounted ? {} : { target: "2031-01-31T09:00", now: FIRST_NOW });
      const countdown = mounted ? config.countdown : { ...config.countdown, timezone: "UTC", showDate: false };
      return { template, config: { ...config, countdown } };
    });
  }, [lang, mounted]);
  const stills = useMemo(() => pages.map(({ config }) => renderStill(config, { ...POSTER, measure: fonts ? measureWith(config) : undefined, now: FIRST_NOW })), [pages, fonts]);
  useEffect(() => {
    for (const { config } of pages) void fontsReady(config, config.content.headline);
  }, [pages]);
  useRunning(root);

  const kinds = PAGE_TYPES.filter(({ id }) => TEMPLATES.some((one) => one.pageType === id));
  const shown = TEMPLATES.filter((one) => type === "all" || one.pageType === type).length;
  return (
    <div ref={root} className="gallery">
      <fieldset className="kinds">
        <legend>What is the page for?</legend>
        <div>
          {[{ id: "all" as const, label: "Everything" }, ...kinds].map(({ id, label }) => (
            <label key={id}>
              <input type="radio" name="kind" className="unseen" checked={type === id} onChange={() => setType(id)} />
              <span>{t(label)}</span>
            </label>
          ))}
        </div>
        <p className="unseen" role="status">
          {plural(shown, "{count} template", "{count} templates")}
        </p>
      </fieldset>
      <ul className="gallery-list" data-filtered={type !== "all" || undefined}>
        {pages.map(({ template }, at) => (
          <li key={template.id} hidden={type !== "all" && template.pageType !== type}>
            <a href={`/builder/?template=${template.id}`} aria-describedby={`about-${template.id}`}>
              <span className="gallery-poster">
                <Still html={stills[at]} />
              </span>
              <h2>{t(template.name)}</h2>
              <span className="gallery-go">Edit this page</span>
            </a>
            <p id={`about-${template.id}`}>{t(template.description)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
