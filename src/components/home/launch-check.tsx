"use client";
import { Check, Eye, OctagonAlert } from "lucide-react";
import { plural } from "@/i18n";
import { type Level, runChecks } from "@/lib/checks";
import type { Doc } from "@/lib/samples";
import { handStart } from "@/lib/start";
import { useLocale } from "@/use-locale";

const signs = { stop: OctagonAlert, look: Eye, good: Check } as const satisfies Record<Level, unknown>;

/** The look over the page before it goes out, done on the page in front of the wall. */
export function LaunchCheck({ doc, now, start }: { doc: Doc; now: number; start: { template: string; name: string; target: string } }) {
  useLocale();
  const checks = runChecks(doc, { now });
  const stops = checks.filter((one) => one.level === "stop").length;
  return (
    <section className="check on-wall" aria-labelledby="check-title">
      <div className="check-words">
        <h2 id="check-title">Nothing goes out half-pasted</h2>
        <p>The builder reads the page before you do. This is what it says about the one in front right now, and most of it can be put right with one click.</p>
        <a className="btn" href={`/builder/?template=${start.template}`} onClick={() => handStart(start)}>
          Put it right in the builder
        </a>
      </div>
      <div className="check-sheet">
        <p className="check-count">{stops ? plural(stops, "{count} thing to do before the launch", "{count} things to do before the launch") : "Ready for launch"}</p>
        <ul>
          {checks.map(({ id, level, title, detail }) => {
            const Sign = signs[level];
            return (
              <li key={id} data-level={level}>
                <Sign size={22} aria-hidden="true" />
                <p>
                  <strong>{title}</strong>
                  <span data-user-content="">{detail}</span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
