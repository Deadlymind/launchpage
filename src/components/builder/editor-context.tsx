"use client";

import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from "react";
import { useLocale } from "@/use-locale";
import { localizeSamples, retainSamples } from "@/lib/sample-copy";
import type { PageConfig } from "@/lib/types";

interface HistoryState {
  past: PageConfig[];
  present: PageConfig;
  future: PageConfig[];
  lastKey: string | null;
  lastTime: number;
}

type Action =
  | { type: "change"; fn: (c: PageConfig) => PageConfig; key: string | null; time: number }
  | { type: "reset"; config: PageConfig }
  | { type: "undo" }
  | { type: "redo" };

const LIMIT = 80;
const COALESCE_MS = 900;

function reducer(state: HistoryState, action: Action): HistoryState {
  switch (action.type) {
    case "change": {
      const current = localizeSamples(state.present);
      const change = action.fn(current);
      if (change === current) return state;
      const next = retainSamples(current, change);
      const coalesce = action.key !== null && action.key === state.lastKey && action.time - state.lastTime < COALESCE_MS;
      return {
        past: coalesce ? state.past : [...state.past.slice(-LIMIT), state.present],
        present: next,
        future: [],
        lastKey: action.key,
        lastTime: action.time,
      };
    }
    case "reset":
      return { past: [], present: action.config, future: [], lastKey: null, lastTime: 0 };
    case "undo": {
      if (!state.past.length) return state;
      const prev = state.past[state.past.length - 1];
      return { past: state.past.slice(0, -1), present: prev, future: [state.present, ...state.future], lastKey: null, lastTime: 0 };
    }
    case "redo": {
      if (!state.future.length) return state;
      const [next, ...rest] = state.future;
      return { past: [...state.past, state.present], present: next, future: rest, lastKey: null, lastTime: 0 };
    }
  }
}

type SectionPatch<K extends keyof PageConfig> = PageConfig[K] extends unknown[]
  ? PageConfig[K]
  : PageConfig[K] extends object
    ? Partial<PageConfig[K]>
    : PageConfig[K];

export interface EditorApi {
  config: PageConfig;
  canUndo: boolean;
  canRedo: boolean;
  /** Functional update. Pass a `key` to merge rapid edits (typing) into one undo step. */
  update: (fn: (c: PageConfig) => PageConfig, key?: string | null) => void;
  set: <K extends keyof PageConfig>(section: K, patch: SectionPatch<K>) => void;
  setBackground: (patch: Partial<PageConfig["design"]["background"]>) => void;
  reset: (config: PageConfig) => void;
  undo: () => void;
  redo: () => void;
}

const EditorContext = createContext<EditorApi | null>(null);

export function EditorProvider({ initial, children }: { initial: PageConfig; children: ReactNode }) {
  const lang = useLocale();
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    past: [],
    present: initial,
    future: [],
    lastKey: null,
    lastTime: 0,
  }));

  const update = useCallback((fn: (c: PageConfig) => PageConfig, key: string | null = null) => {
    dispatch({ type: "change", fn, key, time: Date.now() });
  }, []);

  const api = useMemo<EditorApi>(
    () => ({
      config: localizeSamples(state.present),
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      update,
      set: (section, patch) => {
        const keys = patch && typeof patch === "object" && !Array.isArray(patch) ? Object.keys(patch).join(",") : "";
        update((c) => {
          const current = c[section];
          const value =
            Array.isArray(current) || typeof current !== "object" || current === null
              ? patch
              : { ...(current as object), ...(patch as object) };
          return { ...c, [section]: value } as PageConfig;
        }, `${String(section)}:${keys}`);
      },
      setBackground: (patch) =>
        update(
          (c) => ({ ...c, design: { ...c.design, background: { ...c.design.background, ...patch } } }),
          `bg:${Object.keys(patch).join(",")}`,
        ),
      reset: (config) => dispatch({ type: "reset", config }),
      undo: () => dispatch({ type: "undo" }),
      redo: () => dispatch({ type: "redo" }),
    }),
    [state.present, state.past.length, state.future.length, update, lang],
  );

  return <EditorContext.Provider value={api}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorApi {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used inside <EditorProvider>");
  return ctx;
}
