"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { calm, useFonts } from "@/lib/hooks";
import { POSTER, renameStill, renderStill } from "@/lib/render/still";
import { fontsReady, measureWith } from "@/lib/share";
import { handStart } from "@/lib/start";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { useLocale } from "@/use-locale";
import { SiteHeader } from "../site/site-header";
import { Still } from "../still";
import type { HomePage } from "./home";
import { PLACEHOLDER } from "./home";

interface Props {
  pages: readonly HomePage[];
  typed: string;
  onType: (name: string) => void;
  date: string;
  onDate: (date: string) => void;
  target: string;
  front: string;
  onFront: (id: string) => void;
}

/** Where each poster hangs at first: slot 0 is the front, the others are places on the wall. */
const HANGING = ["minimalist", "status", "product-launch", "luxury", "dark-tech", "construction", "corporate", "gradient", "startup", "domain", "maintenance"];

export function Wall({ pages, typed, onType, date, onDate, target, front, onFront }: Props) {
  const lang = useLocale();
  const fonts = useFonts();
  const list = useRef<HTMLOListElement>(null);
  const [slots, setSlots] = useState<readonly string[]>(HANGING);
  /** Where the two posters that change places were a moment ago. */
  const leaving = useRef(new Map<string, DOMRect>());

  // Drawn once for each language and date. Letters that are typed only change the name, below.
  const [zone, live] = [pages[0].doc.config.countdown.timezone, pages[0].doc.config.countdown.showDate];
  const stills = useMemo(() => {
    void lang;
    return new Map(
      TEMPLATES.map(({ id }) => {
        const page = pages.find((one) => one.id === id);
        return [id, page ? renderStill(page.doc.config, { ...POSTER, now: Date.UTC(2031, 0, 1, 10, 17, 48) }) : ""];
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new drawing for every letter would be a waste; the name is put in by renameStill
  }, [lang, target, zone, live]);

  useLayoutEffect(() => {
    for (const { id, doc } of pages) {
      const root = list.current?.querySelector(`[data-poster="${id}"] .still`)?.shadowRoot;
      if (root) renameStill(root, doc.config, fonts ? measureWith(doc.config) : undefined);
    }
  }, [pages, stills, fonts]);

  // The stylesheet only asks for a font when it is needed, so ask for the letters of the headlines as well.
  useEffect(() => {
    for (const { doc } of pages) void fontsReady(doc.config, doc.config.content.headline);
  }, [pages]);

  const pick = (id: string, byKey: boolean) => {
    leaving.current.clear();
    if (!calm()) {
      for (const one of [id, front]) {
        const box = list.current?.querySelector(`[data-poster="${one}"]`)?.getBoundingClientRect();
        if (box) leaving.current.set(one, box);
      }
    }
    setSlots((now) => now.map((one) => (one === id ? now[0] : one === now[0] ? id : one)));
    onFront(id);
    // The button is gone once its poster is in front. With the keyboard, go on where the poster went.
    if (byKey) list.current?.parentElement?.querySelector<HTMLElement>(".front-go")?.focus();
  };

  useLayoutEffect(() => {
    for (const [id, before] of leaving.current) {
      const element = list.current?.querySelector<HTMLElement>(`[data-poster="${id}"]`);
      if (!element) continue;
      const after = element.getBoundingClientRect();
      element.animate(
        [{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})`, transformOrigin: "0 0", zIndex: 30 }, { transform: "none", transformOrigin: "0 0", zIndex: 30 }],
        { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
    leaving.current.clear();
  }, [slots]);

  const template = getTemplate(front);
  const href = `/builder/?template=${front}`;
  const go = () => handStart({ name: typed.trim(), target });

  return (
    <div className="wall on-wall">
      <SiteHeader />
      <main id="main" className="wall-main">
        <div className="wall-words">
          <h1 id="launch-question">What are you launching?</h1>
          <p className="wall-lead">Type its name and it is on every poster. Pick the one you like, make it yours, and download it as a finished website.</p>
          <div className="strips">
            <input
              id="launch-name"
              className="strip-name"
              aria-labelledby="launch-question"
              value={typed}
              maxLength={60}
              placeholder={PLACEHOLDER}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="go"
              onChange={(event) => onType(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                list.current?.parentElement?.querySelector<HTMLElement>(".front-go")?.focus();
              }}
            />
            <label className="strip-date">
              <span>When does it open?</span>
              <input type="datetime-local" value={date} onChange={(event) => onDate(event.target.value)} />
            </label>
          </div>
        </div>
        <div className="posters">
          <div className="front-bar">
            <a className="btn btn-main front-go" href={href} onClick={go}>
              Edit this page
            </a>
            <p role="status">
              <strong>{t(template.name)}</strong>
            </p>
          </div>
          <ol ref={list} aria-label={t("Templates")}>
            {TEMPLATES.map(({ id, name }) => {
              const slot = slots.indexOf(id);
              return (
                <li key={id} data-poster={id} className={`poster slot-${slot}`}>
                  <Still html={stills.get(id) ?? ""} />
                  {slot === 0 ? (
                    <a className="poster-hit" href={href} onClick={go} tabIndex={-1} aria-hidden="true">
                      {""}
                    </a>
                  ) : (
                    <button type="button" className="poster-hit" onClick={(event) => pick(id, event.detail === 0)}>
                      <span className="unseen">{t("Bring {name} to the front", { name: t(name) })}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </main>
    </div>
  );
}
