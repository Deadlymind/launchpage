"use client";
// One page and everything to work on it with. Each page gets a workspace of its own, so that nothing of one is left in the next.
import { ClipboardCheck, Download, LayoutList, Palette } from "lucide-react";
import { type ReactNode, useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { type Listed, readableSize, save, toast, useCommands, useDraft, useHistory, useIntake } from "@/kit";
import { readImage } from "@/lib/assets";
import { type Check, runChecks } from "@/lib/checks";
import { buildZip, configIn, fileBaseName } from "@/lib/export";
import { useMedia, useNow, useSize } from "@/lib/hooks";
import { usePhoto, useTypefaces } from "@/lib/hooks-page";
import { behindPage } from "@/lib/legibility";
import { normalizeConfig } from "@/lib/normalize";
import { partName } from "@/lib/outline";
import { addVersion, draftKey, nameOf, newPageId, notePage, type PageMeta, readSaved, type Saved, setLastPage, sizeOf, type Why, writePage } from "@/lib/projects";
import { type Change, type Doc, editDoc, localize, textsOf } from "@/lib/samples";
import { shareAsset } from "@/lib/share";
import { useLocale } from "@/use-locale";
import { type Moment, startOf } from "./clock";
import { Contents, LOOK } from "./contents";
import { type Desk, DeskContext } from "./desk";
import type { Device } from "./devices";
import { DownloadDialog } from "./dialogs/download";
import { PagesDialog } from "./dialogs/pages";
import { PreviewDialog } from "./dialogs/preview";
import { VersionsDialog } from "./dialogs/versions";
import { Inspector, type Jump } from "./inspector";
import { Checklist, countOf, LaunchBar, readiness } from "./launch-bar";
import { blank, latest, type Opening, sample, stored } from "./opening";
import { moved } from "./sortable";
import { Stage } from "./stage";
import { Toolbar } from "./toolbar";

type Dialog = "pages" | "versions" | "download" | "preview";
/** What the sheet on a phone shows. */
type Tab = "page" | "look" | "check";

/** A text in a message that follows the language, also when its words arrive later. */
const Say = ({ of }: { of: () => string }) => {
  useLocale();
  return of();
};

const failedToStore = () => toast.error(t("The browser did not let us store that."));

/** The page and its history, and everything that keeps it on this device. */
function usePage(opening: Opening) {
  const { id } = opening;
  const lang = useLocale();
  const history = useHistory<Doc>(() => ({ config: opening.saved.config, samples: opening.saved.samples }));
  const { value: doc, set, amend, reset, undo: undoStep, redo: redoStep } = history;
  const [name, setName] = useState(opening.saved.name);
  const [own, setOwn] = useState(opening.own);
  const now = useRef({ doc, name, own });
  useEffect(() => {
    now.current = { doc, name, own };
  });
  /** Whether a person has changed something in this visit. The language of the samples does not count. */
  const touched = useRef(false);

  useEffect(() => {
    // Samples follow the language.
    void lang;
    amend(localize);
  }, [amend, lang]);

  const saved = useMemo<Saved | null>(() => (own ? { name, config: doc.config, samples: doc.samples } : null), [own, name, doc]);
  const restore = (value: Saved) => {
    const known = readSaved(value);
    if (!known) return;
    reset(localize({ config: known.config, samples: known.samples }));
    setName(known.name);
    setOwn(true);
  };
  const draft = useDraft<Saved>(draftKey(id), saved, restore);

  /** Set once the page has been deleted: from then on nothing about it is stored any more. */
  const gone = useRef(false);
  const note = useEffectEvent((at: number) => {
    const { doc: page, name: called, own: mine } = now.current;
    const value: Saved = { name: called, ...page };
    if (mine && !gone.current && (touched.current || !opening.stored)) void notePage({ id, name: nameOf(value), at, size: sizeOf(value) }).catch(() => undefined);
  });
  useEffect(() => {
    if (draft.savedAt) note(draft.savedAt);
  }, [draft.savedAt]);
  // Another page opens before the last change was stored: the draft writes it on its way out, and the list hears of it here.
  useEffect(() => () => note(Date.now()), []);
  const forget = async () => {
    gone.current = true;
    await draft.forget();
  };

  // On a device that refuses to store anything, the button for the other design must not take the page away.
  useEffect(() => {
    window.loadoutOpenWork = own && draft.refused;
    return () => {
      window.loadoutOpenWork = false;
    };
  }, [own, draft.refused]);

  // From now on this page opens by itself, and the address no longer asks for a template.
  useEffect(() => {
    if (!own) return;
    setLastPage(id);
    const address = new URL(location.href);
    if (!address.searchParams.has("template") && !address.searchParams.has("new")) return;
    address.searchParams.delete("template");
    address.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", address);
  }, [own, id]);

  /** Before the first change of a visit: how the page was goes into the versions. */
  const touch = useCallback(() => {
    if (!touched.current) {
      touched.current = true;
      if (opening.stored) void addVersion(id, now.current.doc, "opened").catch(() => undefined);
    }
    setOwn(true);
  }, [id, opening.stored]);

  /** Goes up with everything that is done to the page. */
  const turn = useRef(0);
  const edit = useCallback(
    (change: Change, label?: string) => {
      turn.current += 1;
      touch();
      set((page) => editDoc(page, change), label);
    },
    [set, touch],
  );
  const undo = useCallback(() => {
    turn.current += 1;
    undoStep();
  }, [undoStep]);
  const redo = useCallback(() => {
    turn.current += 1;
    redoStep();
  }, [redoStep]);
  /** For the Undo in a message: takes back the change just made, and nothing else if more has been done since. */
  const takeBack = useCallback(
    (inverse: Change) => {
      const made = turn.current;
      return () => (turn.current === made ? undo() : edit(inverse));
    },
    [edit, undo],
  );
  const rename = useCallback(
    (next: string | null) => {
      touch();
      setName(next);
    },
    [touch],
  );
  const keep = useCallback(
    async (why: Why, called?: string) => {
      const page = now.current;
      // Nobody misses a sample that was never touched.
      if (!page.own && why === "before") return;
      setOwn(true);
      await addVersion(id, page.doc, why, called);
    },
    [id],
  );
  const { canUndo, canRedo } = history;
  return { id, doc, name, own, saved, draft, steps: useMemo(() => ({ undo, redo, canUndo, canRedo }), [undo, redo, canUndo, canRedo]), edit, takeBack, rename, keep, forget, now };
}

/** The sheet over the lower half of the page on a phone. It says how much of the page it covers. */
function Sheet({ onHeight, children }: { onHeight: (height: number) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const { height } = useSize(box);
  useEffect(() => {
    onHeight(height);
    return () => onHeight(0);
  }, [height, onHeight]);
  return (
    <div className="sheet" ref={box}>
      {children}
    </div>
  );
}

export function Workspace({ opening, news, onOpen }: { opening: Opening; news: readonly PageMeta[]; onOpen: (opening: Opening) => void }) {
  const lang = useLocale();
  const compact = useMedia("(max-width: 799px)");
  const wide = useMedia("(min-width: 1180px)");
  const { id, doc, name, own, saved, draft, steps, edit, takeBack, rename, keep, forget, now } = usePage(opening);
  const { config } = doc;

  const [chosen, setChosen] = useState(opening.part);
  // A section can disappear while it is open, for example through Undo.
  const part = chosen.startsWith("block.") && !config.blocks.some((one) => `block.${one.id}` === chosen) ? "intro" : chosen;
  const [jump, setJump] = useState<Jump | null>(null);
  /** With one side panel: whether it shows the list or the chosen part. */
  const [inside, setInside] = useState(opening.part !== "intro");
  const [tab, setTab] = useState<Tab | null>(opening.part === "template" ? "look" : null);
  const [covered, setCovered] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  // A screen that stands upright has little room for a wide page.
  const upright = useMedia("(orientation: portrait)");
  const [picked, setDevice] = useState<Device | null>(null);
  const device = picked ?? (upright ? "tablet" : "desktop");
  const [moment, setMoment] = useState<Moment>("real");
  const [replay, setReplay] = useState(0);

  const open = useCallback((next: string, field?: string) => {
    setChosen(next);
    setInside(true);
    setTab((LOOK as readonly string[]).includes(next) ? "look" : "page");
    setJump((before) => (field ? { field, turn: (before?.turn ?? 0) + 1 } : null));
  }, []);
  const back = () => setInside(false);

  // What is worked out from the page may come a moment later than the page itself.
  const later = useDeferredValue(doc);
  const photo = usePhoto(config);
  const measured = useTypefaces(useMemo(() => [config], [config]));
  const minute = useNow(60_000, 0);
  const checks = useMemo(() => {
    void lang; // What they say is in the language of the visitor.
    return runChecks(later, { now: minute, photo, size: readableSize });
  }, [later, minute, photo, lang]);
  const texts = useMemo(() => textsOf(config), [config]);

  const makeCard = useCallback(async () => {
    const sharePicture = await shareAsset(now.current.doc.config);
    edit((page_) => ({ ...page_, seo: { ...page_.seo, sharePicture } }));
  }, [edit, now]);
  const mend = useCallback(
    ({ fix }: Check) => {
      if (!fix) return;
      if ("change" in fix) edit(fix.change);
      else {
        open("search");
        makeCard().catch(() => toast.error(t("The picture could not be made.")));
      }
    },
    [edit, makeCard, open],
  );
  const drop = useCallback(
    (block: string) => {
      const { config: before, samples } = now.current.doc;
      const place = before.blocks.findIndex((one) => one.id === block);
      if (place < 0) return;
      const gone = before.blocks[place];
      const texts = [`block.${block}.`, ...gone.items.map((one) => `item.${one.id}.`)];
      edit((page_) => ({ ...page_, blocks: page_.blocks.filter((one) => one.id !== block) }));
      setChosen("intro");
      setInside(false);
      toast(t("{name} deleted", { name: partName(before, `block.${block}`) }), {
        action: {
          label: t("Undo"),
          onClick: takeBack((page_) =>
            page_.blocks.some((one) => one.id === block)
              ? page_
              : { config: { ...page_, blocks: [...page_.blocks.slice(0, place), gone, ...page_.blocks.slice(place)] }, samples: Object.fromEntries(Object.entries(samples).filter(([key]) => texts.some((start) => key.startsWith(start)))) },
          ),
        },
      });
      // The button that did it is gone with the section.
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.bench [aria-current="true"]')?.focus());
    },
    [edit, now, takeBack],
  );
  const desk = useMemo<Desk>(() => ({ doc, config, texts, edit, part, open, checks, mend, makeCard, photo, measured, keep, drop }), [doc, config, texts, edit, part, open, checks, mend, makeCard, photo, measured, keep, drop]);

  // Pages
  const go = async (next: string) => {
    const found = await stored(next);
    if (found) onOpen(found);
    else toast.error(t("This page cannot be read."));
  };
  const arrived = useEffectEvent(() => {
    const others = news.filter((one) => one.id !== id);
    if (!others.length) return;
    const [first] = others;
    if (others.length === 1) toast(<Say of={() => t("{name} from the classic design is here now", { name: first.name })} />, { id: "news", duration: 14_000, action: { label: <Say of={() => t("Open it")} />, onClick: () => void go(first.id) } });
    else toast(<Say of={() => plural(others.length, "{count} page from the classic design is here now", "{count} pages from the classic design are here now")} />, { id: "news", duration: 14_000, action: { label: <Say of={() => t("Show my pages")} />, onClick: () => setDialog("pages") } });
  });
  useEffect(() => arrived(), []);

  const importProject = async (file: File) => {
    let next: Saved;
    try {
      const found = normalizeConfig(configIn(JSON.parse(await file.text())));
      next = { name: t("{name} (imported)", { name: found.brand.name.trim() || t("Untitled project") }), config: found, samples: {} };
    } catch (error) {
      toast.error(error instanceof SyntaxError ? t("The file is not valid JSON.") : t("Not a LaunchPage project file."));
      return;
    }
    const fresh = newPageId();
    try {
      await writePage(fresh, next);
    } catch {
      failedToStore();
    }
    onOpen({ id: fresh, saved: next, own: true, stored: true, part: "intro" });
    toast.success(t("Opened as a new project. Your previous work is still saved."));
  };
  const placePhoto = async (file: File) => {
    try {
      const change = await behindPage(await readImage(file, 2400));
      const { background, textColor, mutedColor, accentColor, accentTextColor, surfaceColor } = now.current.doc.config.design;
      edit(change);
      open("background");
      toast.success(t("The picture is behind your page now"), {
        action: { label: t("Undo"), onClick: takeBack((page_) => ({ ...page_, design: { ...page_.design, background, textColor, mutedColor, accentColor, accentTextColor, surfaceColor } })) },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not read file"));
    }
  };
  const intake = useIntake({
    accept: ".json,image/*",
    dropText: t("Drop a project file, or a picture for the background"),
    onFiles: ([file]) => {
      if (file) void (/\.json$/i.test(file.name) || file.type === "application/json" ? importProject(file) : placePhoto(file));
    },
  });

  // The way out
  const [busy, setBusy] = useState(false);
  const packing = useRef(false);
  const zip = async () => {
    // A second click while the first one is still at work would make a second file.
    if (packing.current) return;
    packing.current = true;
    setBusy(true);
    try {
      const { config: page_ } = now.current.doc;
      save(await buildZip(page_), `${fileBaseName(page_)}-site.zip`);
      void keep("download").catch(failedToStore);
      const stops = countOf(runChecks(now.current.doc, { now: Date.now(), photo }), "stop");
      if (stops && dialog !== "download") toast(plural(stops, "{count} thing to do before the launch", "{count} things to do before the launch"), { id: "stops", action: { label: t("Show"), onClick: () => setDialog("download") } });
    } catch {
      toast.error(t("Could not create the ZIP file"));
    } finally {
      packing.current = false;
      setBusy(false);
    }
  };

  const blocks = config.blocks.findIndex((one) => `block.${one.id}` === part);
  const place = blocks >= 0 ? blocks : config.parts.indexOf(part as (typeof config.parts)[number]);
  const step = (by: number) =>
    edit((page_) => (blocks >= 0 ? { ...page_, blocks: moved(page_.blocks, place, place + by) } : { ...page_, parts: moved(page_.parts, place, place + by) }));
  const group = t("Page");
  // A window over the workspace has the keyboard for itself.
  const free = dialog === null;
  const parts = ["brand", ...config.parts, ...config.blocks.map((one) => `block.${one.id}`), "footer", ...LOOK, "search"];
  const commands: Listed[] = [
    { id: "undo", title: t("Undo"), group, keys: "mod+z", when: steps.canUndo, run: steps.undo },
    { id: "redo", title: t("Redo"), group, keys: ["mod+shift+z", "mod+y"], when: steps.canRedo, run: steps.redo },
    { id: "zip", title: t("Download ZIP"), group, keys: "mod+s", run: () => void zip() },
    { id: "import", title: t("Import project…"), group, keys: "mod+o", run: intake.pick },
    { id: "download", title: t("Download and put online"), group, run: () => setDialog("download") },
    { id: "preview", title: t("Full-screen preview"), group, run: () => setDialog("preview") },
    { id: "pages", title: t("Your projects"), group, run: () => setDialog("pages") },
    { id: "new", title: t("New project"), group, run: () => onOpen(blank()) },
    { id: "versions", title: t("Versions"), group, run: () => setDialog("versions") },
    { id: "up", title: t("Move the selected part up"), group: t("Sections"), keys: "alt+up", when: free && place > 0, run: () => step(-1) },
    { id: "down", title: t("Move the selected part down"), group: t("Sections"), keys: "alt+down", when: free && place >= 0 && place < (blocks >= 0 ? config.blocks : config.parts).length - 1, run: () => step(1) },
    { id: "delete", title: t("Delete the section"), group: t("Sections"), keys: ["delete", "backspace"], when: free && blocks >= 0, run: () => drop(part.slice(6)) },
    { id: "add", title: t("Add a section"), group: t("Sections"), run: () => open("add") },
    { id: "close", title: t("Close the panel"), group: t("Sections"), keys: "escape", onlyKeys: true, when: free && (compact ? tab !== null : !wide && inside), run: () => (compact ? setTab(null) : back()) },
    ...parts.map((one) => ({ id: `part.${one}`, title: t("Go to {name}", { name: partName(config, one) }), group: t("Sections"), run: () => open(one) })),
  ];
  useCommands(commands);

  const choose = (next: string | null) => {
    if (next) open(next);
    // A click beside everything: on a phone the page gets its room back, elsewhere the ground itself was meant.
    else if (compact) setTab(null);
    else open("background");
  };
  const start = startOf(config, moment);
  const showMoment = (next: Moment) => {
    setMoment(next);
    setReplay((count) => count + 1);
    if (next !== "real") open("countdown");
  };
  const stops = countOf(checks, "stop");
  const inspector = <Inspector jump={jump} onBack={wide || (compact && tab === "look") ? undefined : back} />;
  const versions = () => setDialog("versions");

  return (
    <DeskContext value={desk}>
      <div className="bench">
        <Toolbar
          name={name}
          brand={config.brand.name}
          onName={rename}
          own={own}
          draft={draft}
          history={steps}
          onPages={() => setDialog("pages")}
          onVersions={versions}
          onPreview={() => setDialog("preview")}
          onDownload={() => setDialog("download")}
          screen={compact ? undefined : { device, onDevice: setDevice, moment: wide && config.countdown.enabled ? moment : null, onMoment: showMoment, onReplay: () => setReplay((count) => count + 1) }}
        />
        <div className="bench-body">
          {compact ? null : wide || !inside ? (
            <div className="index">
              <Contents />
            </div>
          ) : (
            <div className="inspector">{inspector}</div>
          )}
          <div className="stage">
            <Stage device={device} start={start} replay={replay} covered={compact && tab ? covered : 0} compact={compact} onPart={choose} />
            {compact ? null : <LaunchBar />}
          </div>
          {wide ? <div className="inspector">{inspector}</div> : null}
          {compact && tab ? (
            <Sheet onHeight={setCovered}>
              {tab === "check" ? (
                <div className="sheet-scroll">
                  <h2>{readiness(checks)}</h2>
                  <Checklist />
                </div>
              ) : null}
              {tab === "page" ? (
                inside && !(LOOK as readonly string[]).includes(part) ? (
                  inspector
                ) : (
                  <div className="sheet-scroll">
                    <Contents short onVersions={versions} />
                  </div>
                )
              ) : null}
              {tab === "look" ? (
                <>
                  <div className="look-tabs" role="group" aria-label={t("Look")}>
                    {LOOK.map((one) => (
                      <button key={one} type="button" aria-current={part === one ? "true" : undefined} onClick={() => open(one)}>
                        {partName(config, one)}
                      </button>
                    ))}
                  </div>
                  {inspector}
                </>
              ) : null}
            </Sheet>
          ) : null}
        </div>
        {compact ? (
          <nav className="tabs" aria-label={t("Tools")}>
            <button type="button" aria-expanded={tab === "page"} onClick={() => (tab === "page" ? setTab(null) : (setTab("page"), setInside(false)))}>
              <LayoutList size={21} aria-hidden="true" />
              <span>Page</span>
            </button>
            <button type="button" aria-expanded={tab === "look"} onClick={() => (tab === "look" ? setTab(null) : open((LOOK as readonly string[]).includes(part) ? part : "template"))}>
              <Palette size={21} aria-hidden="true" />
              <span>Look</span>
            </button>
            <button type="button" aria-expanded={tab === "check"} onClick={() => setTab(tab === "check" ? null : "check")}>
              <ClipboardCheck size={21} aria-hidden="true" />
              <span>Check</span>
              {stops ? (
                <b className="num">
                  {stops}
                  <span className="unseen">{readiness(checks)}</span>
                </b>
              ) : null}
            </button>
            <button type="button" className="tabs-main" onClick={() => setDialog("download")}>
              <Download size={21} aria-hidden="true" />
              <span>Download</span>
            </button>
          </nav>
        ) : null}
      </div>
      {intake.field}
      {dialog === "pages" ? (
        <PagesDialog
          current={saved ? { id, saved } : null}
          onClose={() => setDialog(null)}
          onOpen={go}
          onNew={() => onOpen(blank())}
          onImport={intake.pick}
          onRename={rename}
          onGone={async () => {
            await forget();
            onOpen((await latest([id])) ?? sample());
          }}
        />
      ) : null}
      {dialog === "versions" ? <VersionsDialog id={id} onClose={() => setDialog(null)} /> : null}
      {dialog === "download" ? <DownloadDialog busy={busy} onZip={zip} onClose={() => setDialog(null)} /> : null}
      {dialog === "preview" ? <PreviewDialog compact={compact} onClose={() => setDialog(null)} /> : null}
    </DeskContext>
  );
}
