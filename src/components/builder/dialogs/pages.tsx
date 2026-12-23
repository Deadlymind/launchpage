"use client";
// All pages on this device, as posters.
import { Copy, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { readableSize, toast } from "@/kit";
import { ago } from "@/lib/ago";
import { useNow, useSeen } from "@/lib/hooks";
import { listPages, nameOf, newPageId, type PageMeta, readPage, removePage, type Saved, writePage } from "@/lib/projects";
import { POSTER } from "@/lib/render/still";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { Picture } from "../pictures";
import { Window } from "./window";

interface Props {
  /** The page in the workspace, as it is this moment. Null while it is an untouched sample. */
  current: { id: string; saved: Saved } | null;
  onClose: () => void;
  onOpen: (id: string) => Promise<void>;
  onNew: () => void;
  onImport: () => void;
  onRename: (name: string) => void;
  /** The open page has been removed: another one has to take its place. */
  onGone: () => Promise<void>;
}

/** The poster of a page. It is read from the store when it comes into view. */
function Poster({ id, at, saved }: { id: string; at: number; saved?: Saved }) {
  const box = useRef<HTMLSpanElement>(null);
  const seen = useSeen(box, "200px");
  const [config, setConfig] = useState<PageConfig | null>(null);
  useEffect(() => {
    if (!seen || saved) return;
    let active = true;
    readPage(id).then(
      (page) => active && setConfig(page?.config ?? null),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [id, at, seen, saved]);
  const page = saved?.config ?? config;
  return (
    <span ref={box} className="page-poster">
      {page && seen ? <Picture config={page} sheet={POSTER} /> : null}
    </span>
  );
}

function Rename({ name, onDone }: { name: string; onDone: (name: string | null) => void }) {
  useLocale();
  const [typed, setTyped] = useState(name);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.select(), []);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onDone(typed.trim() || null);
      }}
    >
      <input
        ref={input}
        dir="auto"
        aria-label={t("Project name")}
        value={typed}
        maxLength={120}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => onDone(typed.trim() || null)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          onDone(null);
        }}
      />
    </form>
  );
}

/** How much this site has stored on the device, and how much the browser would give it. */
function Storage({ count }: { count: number }) {
  const lang = useLocale();
  const [room, setRoom] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => {
    let active = true;
    navigator.storage?.estimate?.().then(
      ({ usage, quota }) => active && usage !== undefined && quota && setRoom({ usage, quota }),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [count]);
  if (!room) return null;
  return (
    <p className="quiet">
      <span>Browser storage used</span>{" "}
      <span className="num" data-user-content="" lang={lang}>
        {t("{used} of {all}", { used: readableSize(room.usage), all: readableSize(room.quota) })}
      </span>
    </p>
  );
}

export function PagesDialog({ current, onClose, onOpen, onNew, onImport, onRename, onGone }: Props) {
  const lang = useLocale();
  const now = useNow(30_000, 0);
  const [pages, setPages] = useState<PageMeta[] | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  // The open page belongs on the list from its first change on, not only once the browser has stored it.
  const shown = useMemo(() => (pages && current && !pages.some((page) => page.id === current.id) ? [{ id: current.id, name: nameOf(current.saved), at: 0, size: 0 }, ...pages] : pages), [pages, current]);
  const load = useCallback(async () => setPages(await listPages().catch((): PageMeta[] => [])), []);
  useEffect(() => {
    let active = true;
    listPages().then(
      (list) => active && setPages(list),
      () => active && setPages([]),
    );
    return () => {
      active = false;
    };
  }, []);

  const failed = () => toast.error(t("The browser did not let us store that."));
  const busy = useRef(false);
  const running = useRef(Promise.resolve());
  /** One thing at a time: the second click of a double click would make another copy, or delete the next page. */
  const run = (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    running.current = work()
      .catch(failed)
      .then(() => void setTimeout(() => (busy.current = false), 300));
  };
  const saved = async (id: string) => (id === current?.id ? current.saved : await readPage(id));
  const rename = async (page: PageMeta, name: string | null) => {
    setRenaming(null);
    if (!name || name === page.name) return;
    if (page.id === current?.id) onRename(name);
    else {
      const known = await readPage(page.id);
      if (known) await writePage(page.id, { ...known, name });
    }
    setPages((list) => list?.map((one) => (one.id === page.id ? { ...one, name } : one)) ?? null);
  };
  const duplicate = async (page: PageMeta) => {
    const known = await saved(page.id);
    if (!known) return;
    await writePage(newPageId(), { ...known, name: t("Copy of {name}", { name: nameOf(known) }) });
    await load();
    toast.success(t("Project duplicated"));
  };
  const remove = async (page: PageMeta) => {
    const open = page.id === current?.id;
    // Undo has to bring back what is on screen, not what was stored a moment ago.
    if (open && current) await writePage(page.id, current.saved);
    const back = await removePage(page.id);
    const undo = async () => {
      await back();
      if (open) await onOpen(page.id);
      else await load();
    };
    toast(t("{name} deleted", { name: open && current ? nameOf(current.saved) : page.name }), { action: { label: t("Undo"), onClick: () => void running.current.then(undo).catch(failed) } });
    if (open) await onGone();
    else await load();
  };

  return (
    <Window title="Your projects" className="window-pages" onClose={onClose}>
      <div className="window-body">
        <div className="pages-new">
          <button type="button" className="btn btn-main" onClick={onNew}>
            <Plus size={20} aria-hidden="true" />
            <span>New project</span>
          </button>
          <button type="button" className="btn" onClick={onImport}>
            <FileUp size={20} aria-hidden="true" />
            <span>Import project…</span>
          </button>
        </div>
        {shown?.length ? (
          <ul className="page-list">
            {shown.map((page) => {
              const open = page.id === current?.id;
              const name = open && current ? nameOf(current.saved) : page.name;
              return (
                <li key={page.id} data-open={open || undefined}>
                  <button type="button" className="page-open" aria-label={t("Open {name}", { name })} aria-current={open || undefined} onClick={() => (open ? onClose() : run(() => onOpen(page.id)))}>
                    <Poster id={page.id} at={page.at} saved={open ? current?.saved : undefined} />
                  </button>
                  <div>
                    {renaming === page.id ? (
                      <Rename name={name} onDone={(next) => void rename(page, next).catch(failed)} />
                    ) : (
                      <h3 data-user-content="">
                        <bdi>{name}</bdi>
                      </h3>
                    )}
                    <p className="quiet">{open ? t("This one is open") : now ? ago(page.at, now, lang) : ""}</p>
                    <div className="page-tools">
                      <button type="button" className="icon-button" aria-label={t("Rename {name}", { name })} title={t("Rename")} onClick={() => setRenaming(page.id)}>
                        <Pencil size={18} aria-hidden="true" />
                      </button>
                      <button type="button" className="icon-button" aria-label={t("Duplicate {name}", { name })} title={t("Duplicate")} onClick={() => run(() => duplicate(page))}>
                        <Copy size={18} aria-hidden="true" />
                      </button>
                      <button type="button" className="icon-button" aria-label={t("Delete {name}", { name })} title={t("Delete")} onClick={() => run(() => remove(page))}>
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : pages ? (
          <p className="window-empty">No page has been changed yet. The one in front of you is stored with your first word.</p>
        ) : null}
        <Storage count={pages?.length ?? 0} />
        <p className="quiet">Pages stay in this browser and are not sent anywhere. Save a project file if you want to keep one for good.</p>
      </div>
    </Window>
  );
}
