"use client";
import { type Ref, type RefObject, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { remaining } from "@/lib/render/parts";

/**
 * A page as a picture of itself, in a shadow root so that its rules stay with
 * it. The browser builds the first one from the HTML of this site, before any
 * script has run; later ones replace it.
 */
export function Still({ html, className = "", ref }: { html: string; className?: string; ref?: Ref<HTMLDivElement> }) {
  const host = useRef<HTMLDivElement>(null);
  const [first] = useState(html);
  const shown = useRef(first);
  useImperativeHandle(ref, () => host.current as HTMLDivElement);

  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    if (!element.shadowRoot) {
      // Built by script, as after a click on a link: the browser leaves the template alone then.
      element.replaceChildren();
      element.attachShadow({ mode: "open" }).innerHTML = html;
    } else if (shown.current !== html) element.shadowRoot.innerHTML = html;
    shown.current = html;
  }, [html]);

  return <div ref={host} className={`still ${className}`} aria-hidden="true" inert translate="no" data-user-content="" dangerouslySetInnerHTML={{ __html: `<template shadowrootmode="open">${first}</template>` }} />;
}

/** Every still inside `root`, as the page in it. */
export const stillsIn = (root: ParentNode | null): ShadowRoot[] => [...(root?.querySelectorAll(".still") ?? [])].flatMap((element) => element.shadowRoot ?? []);

function tick(root: ParentNode | null): void {
  if (document.hidden) return;
  const now = Date.now();
  const thisYear = String(new Date(now).getFullYear());
  for (const page of stillsIn(root)) {
    for (const year of page.querySelectorAll("[data-lp-year]")) if (year.textContent !== thisYear) year.textContent = thisYear;
    const target = Date.parse(page.querySelector("[data-lp-countdown]")?.getAttribute("data-target") ?? "");
    if (Number.isNaN(target)) continue;
    const numbers = remaining(target, now, page.querySelector('[data-unit="seconds"]') !== null);
    for (const [at, unit] of (["days", "hours", "minutes", "seconds"] as const).entries()) {
      const digits = page.querySelector(`[data-unit="${unit}"]`);
      if (digits && digits.textContent !== numbers[at]) digits.textContent = numbers[at];
    }
  }
}

/** Lets the countdowns in all stills inside `root` run, with one clock for all of them. */
export function useRunning(root: RefObject<HTMLElement | null>): void {
  // After every drawing, so that a new still never shows the moment it was drawn for.
  useLayoutEffect(() => tick(root.current));
  useLayoutEffect(() => {
    const timer = setInterval(() => tick(root.current), 1000);
    return () => clearInterval(timer);
  }, [root]);
}
