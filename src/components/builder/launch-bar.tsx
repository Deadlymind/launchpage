"use client";
// Whether the page is ready to go out, and what is still to do. All of it is worked out from the page: see lib/checks.ts.
import { Check as Tick, ChevronUp, Eye, OctagonAlert } from "lucide-react";
import { useId, useState } from "react";
import { plural, t } from "@/i18n";
import type { Check, Level } from "@/lib/checks";
import { useLocale } from "@/use-locale";
import { useDesk } from "./desk";

const signs = { stop: OctagonAlert, look: Eye, good: Tick } as const satisfies Record<Level, unknown>;
const headings: Record<Level, string> = { stop: "Before the launch", look: "Worth a look", good: "Looked at and fine" };

export const countOf = (checks: readonly Check[], level: Level): number => checks.filter((one) => one.level === level).length;

export function readiness(checks: readonly Check[]): string {
  const stops = countOf(checks, "stop");
  return stops ? plural(stops, "{count} thing to do before the launch", "{count} things to do before the launch") : t("Ready for launch");
}

/** Everything that was looked at. A click on an entry opens the field it is about. A list longer than `most` is opened by a button. */
export function Checklist({ levels = ["stop", "look", "good"], most = 200, onJump }: { levels?: readonly Level[]; most?: number; onJump?: () => void }) {
  useLocale();
  const { checks, open, mend } = useDesk();
  const [whole, setWhole] = useState(false);
  return levels.map((level) => {
    const all = checks.filter((one) => one.level === level);
    const list = whole || all.length <= most + 1 ? all : all.slice(0, most);
    const Sign = signs[level];
    return list.length ? (
      <section key={level} className="checks">
        <h3>{t(headings[level])}</h3>
        <ul>
          {list.map((check) => (
            <li key={check.id} data-level={level}>
              <button
                type="button"
                className="check-name"
                onClick={() => {
                  open(check.part, check.field);
                  onJump?.();
                }}
              >
                <Sign size={20} aria-hidden="true" />
                <span data-user-content="">
                  <strong>{check.title}</strong>
                  <span>{check.detail}</span>
                </span>
              </button>
              {check.fix ? (
                <button type="button" className="btn" onClick={() => mend(check)}>
                  {check.fix.label}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {list.length < all.length ? (
          <button type="button" className="link" onClick={() => setWhole(true)}>
            {t("Show all {count}", { count: all.length })}
          </button>
        ) : null}
      </section>
    ) : null;
  });
}

/** The band under the page: one strip for each thing that was looked at, and the most urgent of them in words. */
export function LaunchBar() {
  useLocale();
  const { checks, open, mend } = useDesk();
  const [shown, setShown] = useState(false);
  const list = useId();
  const first = checks.find((one) => one.level !== "good");
  const stops = countOf(checks, "stop");
  return (
    <section
      className="launch"
      aria-label={t("Check before the launch")}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !shown) return;
        event.stopPropagation();
        setShown(false);
      }}
    >
      <div id={list} className="launch-list" hidden={!shown}>
        <Checklist onJump={() => setShown(false)} />
      </div>
      <div className="launch-strips" aria-hidden="true">
        {checks.map((one) => (
          <i key={one.id} data-level={one.level} />
        ))}
      </div>
      <div className="launch-row">
        <button type="button" className="launch-sum" aria-expanded={shown} aria-controls={list} onClick={() => setShown(!shown)}>
          <ChevronUp size={20} aria-hidden="true" />
          {stops ? (
            <b className="launch-count num" aria-hidden="true">
              {stops}
            </b>
          ) : null}
          <strong>{readiness(checks)}</strong>
        </button>
        {first ? (
          <>
            <button type="button" className="launch-first" onClick={() => open(first.part, first.field)}>
              <span data-user-content="">{first.title}</span>
            </button>
            {first.fix ? (
              <button type="button" className="btn" onClick={() => mend(first)}>
                {first.fix.label}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
      <p className="unseen" role="status">
        {readiness(checks)}
      </p>
    </section>
  );
}
