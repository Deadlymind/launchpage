"use client";
// The page itself, live and in the middle of everything. It runs in a frame that has no
// access to this site: the two talk through messages, see lib/render/edit-script.ts.
import { type RefObject, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { type FontFile, fontFiles, type FontNeed } from "@/lib/font-files";
import { useSize } from "@/lib/hooks";
import { uid } from "@/lib/ids";
import { drawPage, fontNeeds, renderSite } from "@/lib/render";
import type { FromFrame, ToFrame } from "@/lib/render/edit-script";
import { withTexts } from "@/lib/samples";
import { measureWith } from "@/lib/share";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk } from "./desk";
import { type Device, DEVICES } from "./devices";

/** The files of the typefaces, with the letters this page uses. The frame cannot fetch them itself. */
function useFontFiles(config: PageConfig, html: string): readonly FontFile[] {
  const [files, setFiles] = useState<readonly FontFile[]>([]);
  const needs = JSON.stringify(fontNeeds(config));
  const text = useMemo(() => html.replace(/"data:[^"]*"/g, ""), [html]);
  // Other files are needed when another script turns up, not with every letter: sixteen of them count as one here.
  const scripts = useMemo(() => [...new Set(Array.from(text, (letter) => (letter.codePointAt(0) ?? 0) >> 4))].sort((a, b) => a - b).join(" "), [text]);
  const load = useEffectEvent(() => fontFiles(JSON.parse(needs) as FontNeed[], text));
  useEffect(() => {
    let active = true;
    load().then(
      (found) => active && setFiles(found),
      // Without a connection the page shows in the fonts of the device.
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [needs, scripts]);
  return files;
}

interface Drawn {
  html: string;
  css: string;
  fontFaces: string;
  lang: string;
  dir: string;
}

interface Connection {
  /** Moves the clock of the page, or sets it right again. */
  start: number | null;
  /** Goes up when the same moment shall run again. */
  replay: number;
  /** Pixels of the frame that lie under a sheet. */
  hidden: number;
  onPart: (part: string | null) => void;
}

/** Keeps the page in the frame up to date and hears what is done on it. */
function useFrame(frame: RefObject<HTMLIFrameElement | null>, token: string, drawn: Drawn, { start, replay, hidden, onPart }: Connection): void {
  const { edit, part } = useDesk();
  /** Goes up with every document that has reported. */
  const [ready, setReady] = useState(0);
  const sent = useRef({ ready: 0, css: "", fonts: "" });
  /** The part that was chosen on the page itself: there is no need to scroll to it. */
  const chosen = useRef<string | null>(null);

  const post = useEffectEvent((message: ToFrame) => frame.current?.contentWindow?.postMessage({ ...message, token }, "*"));
  const hear = useEffectEvent((message: FromFrame) => {
    if (message.type === "ready") setReady((count) => count + 1);
    if (message.type === "words") edit((config) => withTexts(config, { [message.path]: message.value }), message.path);
    if (message.type === "select") {
      chosen.current = message.part;
      onPart(message.part);
    }
    // The commands of the workspace also work while the page has the keyboard.
    if (message.type === "key") window.dispatchEvent(new KeyboardEvent("keydown", { key: message.key, ctrlKey: message.mod, shiftKey: message.shift, altKey: message.alt, bubbles: true }));
  });
  useEffect(() => {
    const listen = (event: MessageEvent<FromFrame & { token?: string }>) => {
      if (event.source === frame.current?.contentWindow && event.data?.token === token) hear(event.data);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [frame, token]);

  useEffect(() => {
    if (!ready) return;
    const fresh = sent.current.ready !== ready;
    const css = fresh || sent.current.css !== drawn.css ? drawn.css : null;
    const fonts = fresh || sent.current.fonts !== drawn.fontFaces ? drawn.fontFaces : null;
    sent.current = { ready, css: drawn.css, fonts: drawn.fontFaces };
    post({ type: "patch", css, fonts, html: drawn.html, lang: drawn.lang, dir: drawn.dir });
  }, [drawn, ready]);
  useEffect(() => {
    if (ready) post({ type: "time", start });
  }, [ready, start, replay]);
  useEffect(() => {
    if (ready) post({ type: "room", hidden });
  }, [ready, hidden]);
  useEffect(() => {
    if (!ready) return;
    post({ type: "show", part, scroll: chosen.current !== part });
    chosen.current = null;
  }, [ready, part]);
}

interface Props {
  device: Device;
  start: number | null;
  replay: number;
  /** Pixels at the bottom of the stage that a sheet lies over. */
  covered: number;
  /** On a phone the page is as wide as the stage. */
  compact: boolean;
  onPart: (part: string | null) => void;
}

export function Stage({ device, start, replay, covered, compact, onPart }: Props) {
  const lang = useLocale();
  const { config, measured } = useDesk();
  const later = useDeferredValue(config);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const room = useSize(box);
  const [token] = useState(() => uid("edit"));

  const measure = useMemo(() => (measured ? measureWith(later) : undefined), [measured, later]);
  const plain = useMemo(() => {
    void lang; // Some words of the page, such as those for screen readers, follow the language.
    return drawPage(later, { target: "inline", mode: "edit", measure });
  }, [later, measure, lang]);
  const fonts = useFontFiles(later, plain.html);
  const fontFaces = useMemo(() => drawPage(later, { target: "inline", mode: "edit", fonts }).fontFaces, [later, fonts]);
  const drawn = useMemo<Drawn>(() => ({ html: plain.html, css: plain.css, fontFaces, lang: plain.lang, dir: plain.dir }), [plain, fontFaces]);

  const first = useFirst(config, token);

  const size = DEVICES[device];
  const phone = compact || device === "phone";
  let { width, height }: { width: number; height: number } = phone ? DEVICES.phone : size;
  let scale = room.width ? Math.min(1, room.width / width) : 0;
  if (compact) {
    scale = room.width / width;
    height = room.height / (scale || 1);
  } else if (device === "desktop") {
    // As wide as there is room for, and as high as the stage.
    width = Math.max(width, Math.min(1600, room.width));
    scale = room.width / width;
    height = Math.min(1120, Math.max(720, room.height / (scale || 1)));
  } else scale = Math.min(scale, room.height / height);

  useFrame(frame, token, drawn, { start, replay, hidden: scale ? Math.round(covered / scale) : 0, onPart });

  return (
    <div className="stage-room" ref={box}>
      {scale ? (
        <div className="stage-sheet" data-device={phone ? "phone" : device} style={{ width: width * scale, height: height * scale }}>
          <iframe ref={frame} title={t("Your page")} sandbox="allow-scripts" srcDoc={first} style={{ width, height, transform: `scale(${scale})` }} />
        </div>
      ) : null}
    </div>
  );
}

/** The document the frame starts with. It stays while the page changes; only new code for the head needs a new start. */
function useFirst(config: PageConfig, token: string): string {
  const { customHead } = config.seo;
  const begin = () => ({ customHead, html: renderSite(config, { target: "inline", preview: { edit: token } }).html });
  const [first, setFirst] = useState(begin);
  const restart = useEffectEvent(() => setFirst(begin()));
  useEffect(() => {
    if (first.customHead === customHead) return;
    const timer = setTimeout(() => restart(), 600);
    return () => clearTimeout(timer);
  }, [first.customHead, customHead]);
  return first.html;
}
