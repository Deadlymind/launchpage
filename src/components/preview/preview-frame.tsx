"use client";

import { useMemo, useState } from "react";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { localizeSamples } from "@/lib/sample-copy";
import { renderSite } from "@/lib/render";
import { useElementSize } from "@/hooks/use-client";
import { cn } from "@/lib/utils";

export type Device = "desktop" | "tablet" | "mobile";

export const DEVICES: Record<Device, { width: number; height: number; label: string }> = {
  desktop: { width: 1440, height: 900, label: "Desktop" },
  tablet: { width: 820, height: 1180, label: "Tablet" },
  mobile: { width: 390, height: 844, label: "Mobile" },
};

const SANDBOX = "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox";

function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Double-buffered iframe: a new document is rendered invisibly on top of the
 * previous one and only revealed once loaded, so edits never flash white.
 */
function BufferedFrame({ html, nonce, title }: { html: string; nonce: number; title: string }) {
  const key = useMemo(() => `${hash(html)}-${html.length}-${nonce}`, [html, nonce]);
  const [loaded, setLoaded] = useState<{ key: string; html: string } | null>(null);
  const layers = loaded && loaded.key !== key ? [loaded, { key, html }] : [{ key, html }];
  return (
    <>
      {layers.map((layer, i) => {
        const pending = layers.length > 1 && i === layers.length - 1;
        return (
          <iframe
            key={layer.key}
            title={title}
            srcDoc={layer.html}
            sandbox={SANDBOX}
            aria-hidden={pending || undefined}
            tabIndex={pending ? -1 : undefined}
            onLoad={() => {
              if (layer.key === key) setLoaded(layer);
            }}
            className="absolute inset-0 block h-full w-full border-0"
            style={{ opacity: pending ? 0 : 1, pointerEvents: pending ? "none" : undefined }}
          />
        );
      })}
    </>
  );
}

/** Renders the page HTML in a sandboxed iframe, scaled to fit its container. */
export function PreviewFrame({
  config,
  device,
  simulateFrom = null,
  notices = true,
  nonce = 0,
  padding = 24,
  className,
  title = "Live page preview",
}: {
  config: PageConfig;
  device: Device;
  simulateFrom?: number | null;
  notices?: boolean;
  nonce?: number;
  padding?: number;
  className?: string;
  title?: string;
}) {
  const lang = useLocale();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const html = useMemo(
    () => renderSite(localizeSamples(config), { target: "inline", preview: { simulateFrom, notices } }).html,
    [config, simulateFrom, notices, lang],
  );

  const spec = DEVICES[device];
  const availW = Math.max(0, size.width - padding * 2);
  const availH = Math.max(0, size.height - padding * 2);
  let frameW = spec.width;
  let frameH = spec.height;
  let scale = 1;
  if (device === "desktop") {
    // Render at a real desktop width (>= 1280px) and scale down to fit the pane.
    frameW = Math.max(availW, 1280);
    scale = availW > 0 ? availW / frameW : 1;
    frameH = availH > 0 ? availH / scale : spec.height;
  } else {
    scale = availW > 0 && availH > 0 ? Math.min(1, availW / spec.width, availH / spec.height) : 1;
  }
  const ready = size.width > 0;

  return (
    <div ref={ref} className={cn("relative h-full w-full overflow-hidden", className)}>
      {ready && (
        <div
          className="absolute top-1/2 left-1/2"
          style={{ width: frameW * scale, height: frameH * scale, transform: "translate(-50%, -50%)" }}
        >
          <div
            className={cn(
              "relative origin-top-left overflow-hidden bg-white shadow-2xl ring-1 ring-black/10 dark:ring-white/10",
              device === "desktop" ? "rounded-lg" : "rounded-[28px] ring-[6px] ring-neutral-900 dark:ring-neutral-700",
            )}
            style={{ width: frameW, height: frameH, transform: `scale(${scale})` }}
          >
            <BufferedFrame html={html} nonce={nonce} title={title} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Small, non-interactive thumbnail used by template galleries. */
export function TemplateThumb({ config, className }: { config: PageConfig; className?: string }) {
  const lang = useLocale();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const html = useMemo(() => renderSite(localizeSamples(config), { target: "inline", preview: { notices: false } }).html, [config, lang]);
  const W = 1280;
  const scale = size.width > 0 ? size.width / W : 0;
  return (
    <div ref={ref} className={cn("relative aspect-[16/10] w-full overflow-hidden bg-muted", className)}>
      {scale > 0 && (
        <iframe
          title="Template preview"
          srcDoc={html}
          sandbox="allow-scripts"
          tabIndex={-1}
          scrolling="no"
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          style={{ width: W, height: W / 1.6, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}
