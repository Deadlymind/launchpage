"use client";
// The strip of the wall above the workspace: which page this is, whether it is stored, and the way out.
import { Download, Eye, Files, History, Redo2, Undo2 } from "lucide-react";
import { t } from "@/i18n";
import type { Draft } from "@/kit";
import { useLocale } from "@/use-locale";
import { Clock, type Moment } from "./clock";
import { type Device, Devices } from "./devices";

interface Props {
  /** The name somebody gave the project, or null while it goes by the name on the page. */
  name: string | null;
  brand: string;
  onName: (name: string | null) => void;
  own: boolean;
  draft: Draft;
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  onPages: () => void;
  onVersions: () => void;
  onPreview: () => void;
  onDownload: () => void;
  /** Not on a phone: there the page is always as wide as the screen, and the clock is in the preview. */
  screen?: { device: Device; onDevice: (device: Device) => void; moment: Moment | null; onMoment: (moment: Moment) => void; onReplay: () => void };
}

/** Whether the work is safe. An untouched sample has nothing to store. */
function Saved({ own, draft }: { own: boolean; draft: Draft }) {
  useLocale();
  const text = draft.refused ? "Not saved" : !own ? "" : draft.pending || !draft.savedAt ? "Saving…" : "Saved";
  return (
    <p className="bar-state" role="status" data-bad={draft.refused || undefined} title={draft.refused ? t("The browser does not let this site store anything. Export the project to keep it.") : undefined}>
      {text ? t(text) : null}
    </p>
  );
}

export function Toolbar({ name, brand, onName, own, draft, history, onPages, onVersions, onPreview, onDownload, screen }: Props) {
  useLocale();
  const { undo, redo, canUndo, canRedo } = history;
  return (
    <div className="bar on-wall" role="toolbar" aria-label={t("Project")}>
      <button type="button" className="icon-button" aria-label={t("Your projects")} title={t("Your projects")} onClick={onPages}>
        <Files size={21} aria-hidden="true" />
      </button>
      <div className="bar-name">
        <input aria-label={t("Project name")} title={t("Project name")} dir="auto" autoComplete="off" spellCheck={false} maxLength={120} value={name ?? brand} placeholder={t("Untitled project")} onChange={(event) => onName(event.target.value)} onBlur={() => name !== null && !name.trim() && onName(null)} />
        <Saved own={own} draft={draft} />
      </div>
      <button type="button" className="icon-button" disabled={!canUndo} aria-label={t("Undo")} title={t("Undo")} onClick={undo}>
        <Undo2 size={21} aria-hidden="true" />
      </button>
      <button type="button" className="icon-button" disabled={!canRedo} aria-label={t("Redo")} title={t("Redo")} onClick={redo}>
        <Redo2 size={21} aria-hidden="true" />
      </button>
      {screen ? (
        <div className="bar-screen">
          <Devices value={screen.device} onChange={screen.onDevice} />
          {screen.moment === null ? null : <Clock value={screen.moment} onChange={screen.onMoment} onReplay={screen.onReplay} />}
        </div>
      ) : null}
      {screen ? (
        <button type="button" className="icon-button" aria-label={t("Versions")} title={t("Versions")} onClick={onVersions}>
          <History size={21} aria-hidden="true" />
        </button>
      ) : null}
      <button type="button" className="bar-preview" aria-label={t("Full-screen preview")} title={t("Full-screen preview")} onClick={onPreview}>
        <Eye size={21} aria-hidden="true" />
        <span>Preview</span>
      </button>
      {screen ? (
        <button type="button" className="btn btn-main bar-download" onClick={onDownload}>
          <Download size={20} aria-hidden="true" />
          <span>Download</span>
        </button>
      ) : null}
    </div>
  );
}
