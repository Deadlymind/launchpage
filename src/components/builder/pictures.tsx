"use client";
// Options shown as what they are: the page itself, drawn small with that option.
import { type CSSProperties, useDeferredValue, useMemo } from "react";
import { renderStill, type Sheet } from "@/lib/render/still";
import { measureWith } from "@/lib/share";
import type { AnimationKind, CountdownStyle, Design, PageConfig, ProgressStyle } from "@/lib/types";
import { Still } from "../still";
import { useDesk } from "./desk";

/** A moment that shows two digits everywhere, together with the date below. */
const STILL_NOW = Date.UTC(2031, 0, 1, 10, 17, 48);
const running = { target: "2031-01-31T09:00", timezone: "UTC" };

/** The page without anything but its ground, to put one part on it. */
function bare(config: PageConfig, design: Partial<Design>): PageConfig {
  return {
    ...config,
    brand: { ...config.brand, showName: false, logo: null },
    content: { ...config.content, eyebrow: "", description: "", showStatus: false, showPrice: false, showProgress: false, showHighlights: false },
    countdown: { ...config.countdown, enabled: false, label: "", showDate: false, ...running },
    form: { ...config.form, enabled: false },
    contact: { ...config.contact, show: false },
    socials: [],
    buttons: [],
    blocks: [],
    footer: { ...config.footer, enabled: false },
    design: { ...config.design, layout: "centered", frame: "none", animation: "none", headlineScale: "sm", ...design },
  };
}

const alone = ".lp-fit,.lp-headline{display:none!important}.lp-main{padding:12px 16px!important}.lp-main .lp-stack{align-items:stretch}";

/** `now` is the moment its countdown shows, this minute if nothing else is said. */
export function Picture({ config, sheet, css, now }: { config: PageConfig; sheet: Sheet; css?: string; now?: number }) {
  const { measured, minute } = useDesk();
  const moment = now ?? minute;
  const html = useMemo(() => renderStill(config, { ...sheet, css, now: moment, measure: measured ? measureWith(config) : undefined }), [config, sheet, css, moment, measured]);
  return (
    <span className="picture" style={{ "--sheet": sheet.width, aspectRatio: `${sheet.width} / ${sheet.height}` } as CSSProperties}>
      <Still html={html} />
    </span>
  );
}

function useOption(make: (config: PageConfig) => PageConfig, key: string): PageConfig {
  const config = useDeferredValue(useDesk().config);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `make` is the same for the same key
  return useMemo(() => make(config), [config, key]);
}

const strip: Sheet = { width: 480, height: 128 };
export function CountdownPicture({ kind }: { kind: CountdownStyle }) {
  const config = useOption((now) => {
    const page = bare(now, { countdownStyle: kind });
    return { ...page, countdown: { ...page.countdown, enabled: true } };
  }, kind);
  return <Picture config={config} sheet={strip} css={alone} now={STILL_NOW} />;
}

const tall: Sheet = { width: 480, height: 190 };
export function ProgressPicture({ kind }: { kind: ProgressStyle }) {
  const config = useOption((now) => {
    const page = bare(now, { progressStyle: kind });
    return { ...page, content: { ...page.content, showProgress: true } };
  }, kind);
  return <Picture config={config} sheet={tall} css={alone} now={STILL_NOW} />;
}

const patch: Sheet = { width: 480, height: 360 };
export function BackdropPicture({ kind }: { kind: AnimationKind }) {
  const config = useOption((now) => bare(now, { animation: kind }), kind);
  return <Picture config={config} sheet={patch} css=".lp-page{visibility:hidden}" now={STILL_NOW} />;
}

const desk: Sheet = { width: 1280, height: 800 };
/** The whole page with another layout or frame. */
export function PagePicture({ design }: { design: Partial<Pick<Design, "layout" | "frame">> }) {
  const config = useOption((now) => ({ ...now, countdown: { ...now.countdown, ...running }, design: { ...now.design, ...design } }), `${design.layout} ${design.frame}`);
  return <Picture config={config} sheet={desk} now={STILL_NOW} />;
}
