"use client";
// What the workspace and the walls of posters need to know about a page that
// only the browser can tell: how wide its fonts are, and what its photo shows.
import { useEffect, useMemo, useState } from "react";
import type { Rgb } from "./colour";
import { useFonts } from "./hooks";
import { photoGrounds } from "./legibility";
import { fontsReady, installCustomFonts } from "./share";
import type { PageConfig } from "./types";

const typeOf = ({ design }: PageConfig) => `${design.headingFont} ${design.headingWeight}`;

/**
 * Loads what the headlines of these pages are set in. The answer is 0 until they can be
 * measured, and another number whenever they have to be measured again.
 */
export function useTypefaces(pages: readonly PageConfig[]): number {
  const arrived = useFonts();
  const [known, setKnown] = useState("");
  const wanted = pages.map(typeOf).join();
  useEffect(() => {
    let active = true;
    Promise.all(
      pages.map(async (page) => {
        await installCustomFonts(page);
        await fontsReady(page, page.content.headline);
      }),
    ).then(() => active && setKnown(wanted));
    return () => {
      active = false;
    };
  }, [pages, wanted]);
  return known === wanted ? arrived + 1 : 0;
}

/** The lightest, darkest and strongest colours of the photo behind a page, once it has been looked at. */
export function usePhoto(config: PageConfig): readonly Rgb[] | undefined {
  const { kind, image } = config.design.background;
  const photo = kind === "image" ? image : null;
  const [seen, setSeen] = useState<{ id: string; grounds: Rgb[] } | null>(null);
  useEffect(() => {
    if (!photo) return;
    let active = true;
    photoGrounds(photo).then(
      (grounds) => active && setSeen({ id: photo.id, grounds }),
      // A picture that cannot be read is not judged.
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [photo]);
  return useMemo(() => (photo && seen?.id === photo.id ? seen.grounds : undefined), [photo, seen]);
}
