"use client";
import { type CSSProperties, useDeferredValue, useMemo, useRef } from "react";
import { useSize } from "@/lib/hooks";
import { useTypefaces } from "@/lib/hooks-page";
import { renderStill, type Sheet } from "@/lib/render/still";
import { measureWith } from "@/lib/share";
import type { PageConfig } from "@/lib/types";
import { Still } from "../still";

const screens: readonly (Sheet & { id: string; name: string })[] = [
  { id: "desktop", name: "Desktop", width: 1440, height: 900 },
  { id: "tablet", name: "Tablet", width: 820, height: 1180 },
  { id: "phone", name: "Phone", width: 390, height: 844 },
];

/** The chosen page as three screens show it, drawn to one scale. */
export function Widths({ config }: { config: PageConfig }) {
  const later = useDeferredValue(config);
  const fonts = useTypefaces(useMemo(() => [later], [later]));
  const list = useRef<HTMLUListElement>(null);
  const { width: room } = useSize(list);
  const pictures = useMemo(() => screens.map((screen) => ({ ...screen, html: renderStill(later, { ...screen, measure: fonts ? measureWith(later) : undefined, now: Date.UTC(2031, 0, 1, 10, 17, 48) }) })), [later, fonts]);
  return (
    <section className="widths" aria-labelledby="widths-title">
      <div className="widths-words">
        <h2 id="widths-title">One page, three widths</h2>
        <p>The headline is measured and broken into the lines that make it largest, once for a wide page and once for a narrow one. Here all three are drawn to the same scale.</p>
      </div>
      <ul ref={list} className="screens" style={room ? ({ "--room": room } as CSSProperties) : undefined}>
        {pictures.map(({ id, name, width, height, html }) => (
          <li key={id} className={`screen screen-${id}`}>
            <div className="screen-sheet">
              <Still html={html} />
            </div>
            <p>
              <span className="screen-name">{name}</span> <span className="quiet num" translate="no">{`${width} × ${height}`}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
