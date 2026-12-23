"use client";
// What every part of the workspace shares: the page, how to change it, and
// which part of it is open.
import { createContext, useContext } from "react";
import type { Check } from "@/lib/checks";
import type { Rgb } from "@/lib/colour";
import type { Why } from "@/lib/projects";
import type { Change, Doc } from "@/lib/samples";
import type { PageConfig } from "@/lib/types";

export interface Desk {
  doc: Doc;
  config: PageConfig;
  /** Every text of the page by its place. */
  texts: ReadonlyMap<string, string>;
  /** Changes the page. Quick changes with the same label are undone in one step. */
  edit: (change: Change, label?: string) => void;
  /** The part that is open: "countdown", "block.<id>", "colours" and so on. */
  part: string;
  /** Opens a part. With the place of a field, that field gets the focus. */
  open: (part: string, field?: string) => void;
  checks: readonly Check[];
  /** Runs what a check offers to put right. */
  mend: (check: Check) => void;
  /** Makes a picture for sharing from the page and puts it into the page. */
  makeCard: () => Promise<void>;
  /** Main colours of the photo behind the page. */
  photo: readonly Rgb[] | undefined;
  /** Goes up when the typefaces have arrived and a headline can be measured. */
  measured: number;
  /** The time, to the minute, for pictures of a page with its countdown. */
  minute: number;
  /** Puts the page aside as a version, as it is at this moment. */
  keep: (why: Why, name?: string) => Promise<void>;
  /** Takes a section off the page for good, with a way back. */
  drop: (block: string) => void;
}

export const DeskContext = createContext<Desk | null>(null);

export function useDesk(): Desk {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("useDesk outside of the workspace");
  return desk;
}

type Group = { [K in keyof PageConfig]: PageConfig[K] extends readonly unknown[] ? never : PageConfig[K] extends object ? K : never }[keyof PageConfig];

/** Sets some values of one group, such as "countdown". */
export function useSet<K extends Group>(group: K): (values: Partial<PageConfig[K]>, label?: string) => void {
  const { edit } = useDesk();
  return (values, label = `${group}.${Object.keys(values).join()}`) => edit((config) => ({ ...config, [group]: { ...config[group], ...values } }), label);
}
