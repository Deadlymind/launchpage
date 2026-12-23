"use client";
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { fileName, readableSize, save, toast } from "@/kit";
import { fileBaseName, finish } from "@/lib/export";
import { useSeen } from "@/lib/hooks";
import { onePress } from "@/lib/press";
import { renderSite } from "@/lib/render";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";

interface Weight {
  html: number;
  css: number;
  js: number;
  fonts: number;
  all: number;
  /** Addresses of other sites that the browser of a visitor would ask. */
  outside: number;
}

const bytes = (text: string) => new Blob([text]).size;

/** Counts what a browser would fetch by itself. Links that somebody has to click are not among it. */
function outsideRequests(html: string): number {
  const tags = html.match(/<(?:script|link|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)="https?:\/\/[^"]*"/gi) ?? [];
  const inStyles = html.match(/(?:url\(|@import\s+)["']?https?:\/\//gi) ?? [];
  return tags.filter((tag) => !/rel="canonical"/.test(tag)).length + inStyles.length;
}

async function weigh(config: PageConfig): Promise<{ html: string; weight: Weight }> {
  const { html, css, js } = await finish(config, "inline");
  const fonts = [...css.matchAll(/url\("(data:font[^"]+)"\)/g)].reduce((sum, hit) => sum + hit[1].length, 0);
  const all = bytes(html);
  const [design, script] = [bytes(css) - fonts, bytes(js)];
  return { html, weight: { all, css: design, js: script, fonts, html: all - design - script - fonts, outside: outsideRequests(html) } };
}

/** The beginning of the file as it is, only with the design folded up. The name of the page is marked wherever it occurs. */
function Source({ html, name }: { html: string; name: string }) {
  const lines = html
    .replace(/<style>[\s\S]*?<\/style>/g, "<style>…</style>")
    .replace(/(data:[\w/+-]+)[^"]*/g, "$1…")
    .split("\n")
    .filter((line) => line.trim())
    .slice(0, 26);
  const mark = (line: string): ReactNode[] =>
    line.split(/(<[^>]*>?)/).flatMap((part, at) => {
      if (!part) return [];
      const pieces = name ? part.split(name) : [part];
      const inside = pieces.flatMap((piece, n) => (n ? [<mark key={n}>{name}</mark>, piece] : [piece]));
      return [part.startsWith("<") ? <span key={at}>{inside}</span> : <b key={at}>{inside}</b>];
    });
  return (
    <pre className="source" tabIndex={0} aria-label={t("The beginning of the file")} translate="no">
      <code>
        {lines.map((line, at) => (
          <span key={at} className="source-line">
            {mark(line.length > 240 ? `${line.slice(0, 240)}…` : line)}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}

/** What a download holds, opened like a parcel. */
export function Parcel({ config }: { config: PageConfig }) {
  useLocale();
  const later = useDeferredValue(config);
  const box = useRef<HTMLElement>(null);
  const seen = useSeen(box);
  const [packed, setPacked] = useState<{ html: string; weight: Weight } | null>(null);
  const plain = useMemo(() => renderSite(later, { target: "inline", now: Date.UTC(2031, 0, 1) }).html, [later]);

  useEffect(() => {
    if (!seen) return;
    let active = true;
    const timer = setTimeout(() => {
      weigh(later).then(
        (next) => active && setPacked(next),
        () => undefined,
      );
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [later, seen]);

  const download = async () => {
    try {
      const { html } = await finish(config, "inline");
      save(new Blob([html], { type: "text/html;charset=utf-8" }), fileName(fileBaseName(config), "html"));
    } catch {
      toast.error(t("The file could not be made. Check your connection and try again."));
    }
  };

  const { weight } = packed ?? {};
  const contents: [name: string, size: number | undefined][] = [
    [t("The page"), weight?.html],
    [t("Its design"), weight?.css],
    [t("Countdown and form"), weight?.js],
    [t("The letters it uses"), weight?.fonts],
  ];
  return (
    <section ref={box} className="parcel-section" aria-labelledby="parcel-title">
      <div className="parcel-words">
        <h2 id="parcel-title">What is in the parcel</h2>
        <p>One file, with the typeface inside. It runs on any web space, without us, and loads nothing from other sites.</p>
      </div>
      <div className="parcel">
        <i className="flap flap-top" />
        <i className="flap flap-start" />
        <i className="flap flap-end" />
        <div className="parcel-inside">
          <div className="parcel-bill">
            <h3 translate="no">{fileName(fileBaseName(config), "html")}</h3>
            <p className="parcel-size num">{weight ? readableSize(weight.all) : "…"}</p>
            <dl>
              {contents.map(([name, size]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd className="num">{size === undefined ? "…" : readableSize(size)}</dd>
                </div>
              ))}
              <div>
                <dt>{t("Requests to other sites")}</dt>
                <dd className="num">{weight ? weight.outside : "…"}</dd>
              </div>
            </dl>
            <button type="button" className="btn btn-main" onClick={(event) => onePress(event) && void download()}>
              Download this page
            </button>
          </div>
          <Source html={packed?.html ?? plain} name={config.brand.name} />
        </div>
      </div>
    </section>
  );
}
