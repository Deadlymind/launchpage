"use client";
// The way out of the builder: what is still to do, the files, and how to put them online.
import { ClipboardCopy, Code, Download, ExternalLink, FileJson } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { t } from "@/i18n";
import { copy, fileName, readableSize, save, toast } from "@/kit";
import { fileBaseName, projectJson, standaloneHtml } from "@/lib/export";
import { headlinesOf } from "@/lib/headlines";
import { type Host, hostsFor } from "@/lib/hosting";
import { onePress } from "@/lib/press";
import { useLocale } from "@/use-locale";
import { useDesk } from "../desk";
import { Checklist, countOf, readiness } from "../launch-bar";
import { Window } from "./window";

/** The code as people read it, with pictures and letters folded up. */
const folded = (html: string): string => html.replace(/data:([a-z0-9.+/-]+);base64,[A-Za-z0-9+/=]{200,}/gi, (_all, mime: string) => `data:${mime};base64,…`);

/** The page as one file. It is made when the window opens, so that its size is known and copying is allowed. */
function useStandalone(): { html: string; size: number } | "failed" | null {
  const { config } = useDesk();
  const lang = useLocale();
  const [made, setMade] = useState<{ html: string; size: number } | "failed" | null>(null);
  useEffect(() => {
    let active = true;
    standaloneHtml(config).then(
      (html) => active && setMade({ html, size: new Blob([html]).size }),
      () => active && setMade("failed"),
    );
    return () => {
      active = false;
    };
  }, [config, lang]);
  return made;
}

function OneFile({ onKeep }: { onKeep: () => void }) {
  useLocale();
  const { config } = useDesk();
  const made = useStandalone();
  const [shown, setShown] = useState(false);
  const name = fileName(fileBaseName(config), "html");
  const ready = made !== null && made !== "failed" ? made : null;
  return (
    <section className="way">
      <h3>
        <span>One HTML file</span> {ready ? <span className="num quiet">{readableSize(ready.size)}</span> : null}
      </h3>
      <p>Everything inside, letters and pictures too. For hosts that take a single file, and for a look on another device.</p>
      {made === "failed" ? <p className="hint hint-bad">The file could not be made. Check your connection and try again.</p> : null}
      <div className="way-do">
        <button
          type="button"
          className="btn"
          disabled={!ready}
          onClick={(event) => {
            if (!ready || !onePress(event)) return;
            save(new Blob([ready.html], { type: "text/html;charset=utf-8" }), name);
            onKeep();
          }}
        >
          <Download size={18} aria-hidden="true" />
          <span>Download single HTML</span>
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => void (ready && copy(ready.html, t("HTML copied to clipboard")))}>
          <ClipboardCopy size={18} aria-hidden="true" />
          <span>Copy full HTML</span>
        </button>
        <button type="button" className="btn" disabled={!ready} aria-expanded={shown} onClick={() => setShown(!shown)}>
          <Code size={18} aria-hidden="true" />
          <span>View code</span>
        </button>
      </div>
      {shown && ready ? (
        <pre className="code-view" tabIndex={0} dir="ltr" translate="no" data-user-content="" aria-label={t("The code of the page")}>
          <code>{folded(ready.html)}</code>
        </pre>
      ) : null}
    </section>
  );
}

function Hosting() {
  const lang = useLocale();
  const { config } = useDesk();
  const hosts = useMemo(() => {
    void lang; // Some of the names are words.
    return hostsFor(config);
  }, [config, lang]);
  const [chosen, setChosen] = useState(hosts[0].id);
  const host: Host = hosts.find((one) => one.id === chosen) ?? hosts[0];
  return (
    <section className="hosting">
      <h3>Put it online</h3>
      <fieldset className="hosts">
        <legend className="unseen">Where should the page go?</legend>
        {hosts.map((one) => (
          <label key={one.id} className="chip">
            <input type="radio" name="host" className="unseen" checked={one.id === host.id} onChange={() => setChosen(one.id)} />
            <span translate="no">{one.name}</span>
          </label>
        ))}
      </fieldset>
      <ol data-user-content="">
        {host.steps().map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {host.address ? (
        <a className="btn" href={host.address} target="_blank" rel="noreferrer">
          <ExternalLink size={18} aria-hidden="true" />
          <span data-user-content="">{t("Open {name}", { name: host.name })}</span>
        </a>
      ) : null}
      {host.code?.map((one) => (
        <figure key={one.name} className="snippet">
          <figcaption>
            <span translate="no">{one.name}</span>
            <button type="button" className="link" onClick={() => void copy(one.text)}>
              Copy
            </button>
          </figcaption>
          <pre tabIndex={0} dir="ltr" translate="no" aria-label={one.name}>
            <code>{one.text}</code>
          </pre>
        </figure>
      ))}
    </section>
  );
}

export function DownloadDialog({ busy, onZip, onClose }: { busy: boolean; onZip: () => Promise<void>; onClose: () => void }) {
  useLocale();
  const { config, checks, keep } = useDesk();
  const compared = headlinesOf(config);
  const base = fileBaseName(config);
  const kept = () => void keep("download").catch(() => toast.error(t("The browser did not let us store that.")));
  return (
    <Window title="Download" className="window-download" onClose={onClose}>
      <div className="window-body download">
        <div>
          {countOf(checks, "stop") ? (
            <div className="download-stops">
              <p>
                <strong>{readiness(checks)}</strong>
              </p>
              <Checklist levels={["stop"]} most={3} onJump={onClose} />
            </div>
          ) : null}
          <section className="way way-main">
            <h3>The whole site as a ZIP file</h3>
            <p>
              {compared.length > 1 ? t("One complete page for each of your {count} headlines, with everything a web space needs.", { count: compared.length }) : "The page, its design, letters and pictures as separate files, and a README with the steps to put it online."}
            </p>
            <div className="way-do">
              <button type="button" className="btn btn-main" disabled={busy} onClick={(event) => onePress(event) && void onZip()}>
                <Download size={20} aria-hidden="true" />
                <span>{busy ? t("Packaging your site…") : t("Download ZIP")}</span>
              </button>
            </div>
          </section>
          <OneFile onKeep={kept} />
          <section className="way">
            <h3>The project itself</h3>
            <p>To go on with later, on another computer or with somebody else. Import it in the builder. The ZIP file holds a copy as well.</p>
            <div className="way-do">
              <button type="button" className="btn" onClick={(event) => onePress(event) && save(projectJson(config), `${base}.launchpage.json`)}>
                <FileJson size={18} aria-hidden="true" />
                <span>Export project (.json)</span>
              </button>
            </div>
          </section>
        </div>
        <Hosting />
      </div>
    </Window>
  );
}
