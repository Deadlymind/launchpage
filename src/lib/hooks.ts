"use client";
import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from "react";

const never = () => () => undefined;

/** False on the server and while the page wakes up, true from then on. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

export function useMedia(query: string): boolean {
  const listen = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    [query],
  );
  return useSyncExternalStore(
    listen,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const calm = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Size {
  width: number;
  height: number;
}

/** The size of an element in CSS pixels, kept up to date. Zero until it has been measured. */
export function useSize(ref: RefObject<Element | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((before) => (before.width === width && before.height === height ? before : { width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

let loadedFonts = 0;
const fontListeners = new Set<() => void>();
const fontsLoaded = () => {
  loadedFonts += 1;
  for (const listener of fontListeners) listener();
};
function listenForFonts(changed: () => void) {
  if (!fontListeners.size) document.fonts.addEventListener("loadingdone", fontsLoaded);
  fontListeners.add(changed);
  return () => {
    fontListeners.delete(changed);
    if (!fontListeners.size) document.fonts.removeEventListener("loadingdone", fontsLoaded);
  };
}

/** Goes up whenever a web font has arrived. What was measured with its fallback has to be measured again then. */
export function useFonts(): number {
  return useSyncExternalStore(
    listenForFonts,
    () => loadedFonts,
    () => 0,
  );
}

/** A clock that moves in steps, so that what depends on it stays the same in between. `start` is what the built page says. */
export function useNow(step: number, start: number): number {
  const tick = useCallback(
    (changed: () => void) => {
      const timer = setInterval(changed, step);
      return () => clearInterval(timer);
    },
    [step],
  );
  return useSyncExternalStore(
    tick,
    () => Math.floor(Date.now() / step) * step,
    () => start,
  );
}

/** Turns true when the element comes near the window, and stays so. */
export function useSeen(ref: RefObject<Element | null>, margin = "300px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setSeen(true), { rootMargin: margin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, seen, margin]);
  return seen;
}
