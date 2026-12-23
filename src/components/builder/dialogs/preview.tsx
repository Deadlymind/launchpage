"use client";
// The page as visitors get it: the finished file, on three kinds of screens and at any moment of its countdown.
import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { finish } from "@/lib/export";
import { useSize } from "@/lib/hooks";
import { esc } from "@/lib/render/context";
import { useLocale } from "@/use-locale";
import { Clock, type Moment, startOf } from "../clock";
import { useDesk } from "../desk";
import { type Device, Devices, DEVICES } from "../devices";
import { Window } from "./window";

const sandbox = "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox";

/** The page alone in a tab. It stays inside a frame without access to this site, because it may hold code from elsewhere. */
function openAlone(html: string, title: string): void {
  const shell = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>html,body{margin:0;height:100%}iframe{display:block;width:100%;height:100%;border:0}</style><iframe title="${esc(title)}" sandbox="${sandbox}" srcdoc="${esc(html)}"></iframe>`;
  const address = URL.createObjectURL(new Blob([shell], { type: "text/html;charset=utf-8" }));
  if (!window.open(address, "_blank")) toast.error(t("The browser blocked the new tab."));
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

export function PreviewDialog({ compact, onClose }: { compact: boolean; onClose: () => void }) {
  const lang = useLocale();
  const { config } = useDesk();
  const [device, setDevice] = useState<Device>("desktop");
  const [moment, setMoment] = useState<Moment>("real");
  const [turn, setTurn] = useState(0);
  const [page, setPage] = useState<{ html: string; turn: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const room = useSize(box);
  const start = startOf(config, moment);

  useEffect(() => {
    let active = true;
    finish(config, "inline", { from: start }).then(
      ({ html }) => active && setPage({ html, turn }),
      () => active && toast.error(t("The page could not be drawn. Check your connection and try again.")),
    );
    return () => {
      active = false;
    };
  }, [config, start, turn, lang]);

  // The desktop is as wide as the window; smaller screens have their real size, or as much of it as fits.
  const whole = device === "desktop" || compact;
  const { width, height } = DEVICES[device];
  const scale = whole ? 1 : Math.min(1, room.width / width, room.height / height);
  return (
    <Window
      title="Preview"
      className="window-preview"
      onClose={onClose}
      tools={
        <>
          {compact ? null : <Devices value={device} onChange={setDevice} />}
          {config.countdown.enabled ? <Clock value={moment} onChange={(next) => (setMoment(next), setTurn((count) => count + 1))} onReplay={() => setTurn((count) => count + 1)} /> : null}
          <button type="button" className="icon-button" disabled={!page} aria-label={t("Open in new tab")} title={t("Open in new tab")} onClick={() => page && openAlone(page.html, config.brand.name || t("Your page"))}>
            <ExternalLink size={20} aria-hidden="true" />
          </button>
        </>
      }
    >
      <div ref={box} className="preview-room">
        {page && room.width ? (
          <div className="preview-sheet" data-device={whole ? undefined : device} style={whole ? undefined : { width: width * scale, height: height * scale }}>
            <iframe key={page.turn} title={t("Your page")} sandbox={sandbox} srcDoc={page.html} style={whole ? undefined : { width, height, transform: `scale(${scale})` }} />
          </div>
        ) : (
          <p role="status">Opening your page…</p>
        )}
      </div>
    </Window>
  );
}
