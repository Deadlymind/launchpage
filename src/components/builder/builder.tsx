"use client";

import { t as translate, locale } from "@/i18n";
import { LanguageMenu } from "../../app/language";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CodeIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileArchiveIcon,
  FileCodeIcon,
  FileJsonIcon,
  FolderIcon,
  Maximize2Icon,
  MonitorIcon,
  PaletteIcon,
  PencilLineIcon,
  PlayIcon,
  Redo2Icon,
  RocketIcon,
  RotateCcwIcon,
  Settings2Icon,
  SmartphoneIcon,
  TabletIcon,
  TimerIcon,
  Undo2Icon,
  UploadIcon,
  XIcon,
  EyeIcon,
  CheckIcon,
  LoaderIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme-toggle";
import { EditorProvider, useEditor } from "./editor-context";
import { ContentPanel } from "./content-panel";
import { DesignPanel } from "./design-panel";
import { SettingsPanel } from "./settings-panel";
import { TemplateDialog } from "./template-dialog";
import { ProjectsDialog } from "./projects-dialog";
import { CodeDialog } from "./code-dialog";
import { DEVICES, PreviewFrame, type Device } from "@/components/preview/preview-frame";
import { useDebounced, useMounted } from "@/hooks/use-client";
import type { PageConfig, ProjectMeta } from "@/lib/types";
import { applyPageType, normalizeConfig } from "@/lib/defaults";
import { applyTemplateDesign, configFromTemplate, getTemplate, TEMPLATES } from "@/lib/templates";
import {
  createProjectId,
  deleteProject,
  lastProjectId,
  listProjects,
  loadProject,
  renameProject,
  saveProject,
  StorageFullError,
  storageUsage,
} from "@/lib/storage";
import { copyText, downloadHtml, downloadProjectJson, downloadZip, extractConfig, standaloneHtml } from "@/lib/export";
import { esc, isValidEndpoint, pageDirection } from "@/lib/render";
import { zonedToEpoch } from "@/lib/timezone";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- session */

interface Session {
  id: string;
  name: string;
  nameTemplate?: string;
  config: PageConfig;
  firstRun: boolean;
}

function newSession(templateId: string, firstRun = false): Session {
  const t = getTemplate(templateId);
  return {
    id: createProjectId(),
    name: t.brandName ?? translate("{name} page", { name: translate(t.name) }),
    nameTemplate: t.brandName ? undefined : t.name,
    config: configFromTemplate(t.id),
    firstRun,
  };
}

function bootSession(): Session {
  const params = new URLSearchParams(window.location.search);
  const tpl = params.get("template");
  if (tpl && TEMPLATES.some((t) => t.id === tpl)) return newSession(tpl);
  if (params.get("new") === "1") return newSession("gradient", true);
  const last = lastProjectId();
  const candidates = [last, ...listProjects().map((p) => p.id)].filter(Boolean) as string[];
  for (const id of candidates) {
    const config = loadProject(id);
    if (config) {
      const meta = listProjects().find((p) => p.id === id);
      return { id, name: meta?.name ?? translate("Untitled project"), config, firstRun: false };
    }
  }
  return newSession("gradient", true);
}

export function Builder() {
  const mounted = useMounted();
  if (!mounted) return <BuilderSkeleton />;
  return <BuilderLoader />;
}

function BuilderSkeleton() {
  return (
    <div className="flex h-dvh flex-col">
      <div className="h-14 border-b" />
      <div className="flex flex-1">
        <div className="hidden w-[380px] border-r lg:block" />
        <div className="bg-dots flex flex-1 items-center justify-center bg-muted/40">
          <LoaderIcon className="size-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}

function BuilderLoader() {
  const [session, setSession] = useState<Session>(bootSession);

  // Drop one-shot URL params (?template=, ?new=) so a refresh reopens the saved project.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("template") || url.searchParams.has("new")) {
      url.searchParams.delete("template");
      url.searchParams.delete("new");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  return (
    <EditorProvider key={session.id} initial={session.config}>
      <Workspace session={session} onSwitch={setSession} />
    </EditorProvider>
  );
}

/* -------------------------------------------------------------- workspace */

type SimMode = "live" | "10s" | "65s" | "expired";

function Workspace({ session, onSwitch }: { session: Session; onSwitch: (s: Session) => void }) {
  const editor = useEditor();
  const { config, undo, redo, canUndo, canRedo, update } = editor;

  const [customName, setName] = useState(session.nameTemplate ? undefined : session.name);
  const name = customName ?? translate("{name} page", { name: translate(session.nameTemplate!) });
  const [device, setDevice] = useState<Device>("desktop");
  const [tab, setTab] = useState("content");
  const [sim, setSim] = useState<SimMode>("live");
  const [nonce, setNonce] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [templateDialog, setTemplateDialog] = useState<null | "apply" | "new">(session.firstRun ? "new" : null);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [projects, setProjects] = useState<ProjectMeta[]>(() => listProjects());
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const importInput = useRef<HTMLInputElement>(null);
  const storageWarned = useRef(false);
  /** What is in the store of this browser. */
  const kept = useRef<{ config: PageConfig; name: string } | null>(null);

  /* ---- autosave */
  const persist = useCallback(
    (cfg: PageConfig, projectName: string) => {
      try {
        saveProject(session.id, projectName, cfg);
        kept.current = { config: cfg, name: projectName };
        setProjects(listProjects());
        setSaveState("saved");
        storageWarned.current = false;
        window.loadoutOpenWork = false;
        return true;
      } catch (err) {
        setSaveState("error");
        // The browser's storage is full or closed: the button for the design opens a tab of its own then, so that this page stays.
        window.loadoutOpenWork = true;
        if (!storageWarned.current) {
          storageWarned.current = true;
          toast.error(err instanceof StorageFullError ? err.message : "Could not save the project in this browser.", {
            description: "Export a project JSON file to keep your work safe.",
          });
        }
        return false;
      }
    },
    [session.id],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setSaveState("saving");
      persist(config, name);
    }, 600);
    return () => clearTimeout(t);
  }, [config, name, persist]);

  // Autosave waits 600 ms; closing the tab or leaving for the home page inside that time must not lose the last edit.
  const latest = useRef({ config, name });
  useEffect(() => {
    latest.current = { config, name };
  }, [config, name]);
  useEffect(() => {
    const flush = () => {
      // Whoever only looks changes nothing: not even the time of the last change.
      if (kept.current?.config === latest.current.config && kept.current.name === latest.current.name) return;
      persist(latest.current.config, latest.current.name);
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [persist]);

  /* ---- shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) {
        if (e.key === "Escape") setFullscreen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      // A slider or colour picker keeps focus on its <input>, but nobody is typing there: Ctrl+Z must still undo.
      const textInput = target?.tagName === "INPUT" && !["range", "color", "checkbox", "radio", "file", "button"].includes((target as HTMLInputElement).type);
      const typing = !!target && (textInput || target.tagName === "TEXTAREA" || target.isContentEditable);
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        if (persist(config, name)) toast.success("Project saved in this browser");
      } else if (!typing && key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (!typing && (key === "y" || (key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [config, name, persist, undo, redo]);

  /* ---- preview */
  const previewConfig = useDebounced(config, 220);
  const targetEpoch = zonedToEpoch(previewConfig.countdown.target, previewConfig.countdown.timezone);
  const simulateFrom = useMemo(() => {
    if (sim === "live" || !previewConfig.countdown.enabled || !Number.isFinite(targetEpoch)) return null;
    if (sim === "10s") return targetEpoch - 10_000;
    if (sim === "65s") return targetEpoch - 65_000;
    return targetEpoch + 1_000;
  }, [sim, targetEpoch, previewConfig.countdown.enabled]);

  /* ---- actions */
  const switchTo = (next: Session) => {
    persist(config, name);
    onSwitch(next);
  };

  const applyTemplate = (templateId: string, replace: boolean) => {
    const t = getTemplate(templateId);
    if (templateDialog === "new") {
      const s = newSession(t.id);
      persist(config, name);
      try {
        saveProject(s.id, s.name, s.config);
      } catch {
        /* surfaced by autosave */
      }
      onSwitch(s);
      setTemplateDialog(null);
      toast.success(`Started a new page from “${t.name}”`);
      return;
    }
    update((c) => {
      let next = replace ? applyPageType(c, t.pageType, true) : c;
      next = applyTemplateDesign(next, t);
      return next;
    });
    setTemplateDialog(null);
    toast.success(`Applied “${t.name}”`, { description: "Press Ctrl+Z to undo." });
  };

  // With the fallback "Show an email button" and a contact email, the page shows that button instead of the form.
  const mailtoOk = config.form.fallback === "mailto" && config.contact.email.trim() !== "";

  const formWarning = () => {
    const f = config.form;
    if (f.enabled && !(f.endpoint.trim() && isValidEndpoint(f.endpoint.trim())) && !mailtoOk) {
      toast.warning("Signup form not included", {
        description: f.endpoint.trim() ? "The form endpoint must be a full http(s) URL. Until it is fixed the exported page will not show the form." : "No form endpoint is configured, so the exported page shows no form.",
      });
    }
  };

  const doDownloadHtml = () => {
    formWarning();
    downloadHtml(config);
    toast.success("Standalone HTML downloaded");
  };

  const doDownloadZip = () => {
    formWarning();
    toast.promise(downloadZip(config), {
      loading: "Packaging your site…",
      success: "ZIP downloaded — HTML, CSS, JS, assets and README",
      error: "Could not create the ZIP file",
    });
  };

  const doCopy = async () => {
    try {
      await copyText(standaloneHtml(config));
      toast.success("Full HTML copied to clipboard");
    } catch {
      toast.error("Clipboard access was blocked. Use View code instead.");
    }
  };

  const openInTab = () => {
    // A blob: page has this app's origin, so the page's own code (custom head code) could read every saved
    // project. It runs in the same sandbox as the preview instead.
    const title = esc(config.seo.title.trim() || config.brand.name.trim() || translate("Preview"));
    const shell = `<!DOCTYPE html><html lang="${esc(config.seo.lang || locale())}" dir="${pageDirection(config.seo.lang)}"><meta charset="utf-8"><title>${title}</title><style>html,body{height:100%;margin:0}iframe{display:block;width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc(standaloneHtml(config))}"></iframe></html>`;
    const url = URL.createObjectURL(new Blob([shell], { type: "text/html" }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const imported = normalizeConfig(extractConfig(parsed));
      const s: Session = {
        id: createProjectId(),
        name: translate("{name} (imported)", { name: imported.brand.name || translate("Imported") }),
        config: imported,
        firstRun: false,
      };
      persist(config, name);
      saveProject(s.id, s.name, s.config);
      onSwitch(s);
      toast.success("Project imported", { description: "Opened as a new project. Your previous work is still saved." });
    } catch (err) {
      toast.error("Import failed", { description: err instanceof StorageFullError ? err.message : err instanceof SyntaxError ? "The file is not valid JSON." : "Not a LaunchPage project file." });
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  };

  const formHidden = config.form.enabled && !(config.form.endpoint.trim() && isValidEndpoint(config.form.endpoint.trim())) && !mailtoOk;

  /* ---- render */
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {/* Top bar */}
      {/* The gallery of a first visit lies over everything. The button for the other design can be reached above it. */}
      <header className={cn("flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-3", templateDialog === "new" && "[&_.ld-design]:z-60")}>
        <Link href="/" onClick={() => void persist(config, name)} className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted" aria-label="LaunchPage home">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <RocketIcon className="size-4" />
          </span>
          <span className="hidden text-sm font-semibold xl:inline">LaunchPage</span>
        </Link>
        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />
        <div className="flex min-w-0 items-center gap-1 max-[390px]:px-0!">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Project name"
            dir="auto"
            className="w-28 min-w-0 truncate rounded-md bg-transparent px-1.5 py-1 text-sm font-medium outline-none hover:bg-muted focus:bg-muted focus:ring-2 focus:ring-ring/40 sm:w-44"
          />
          <span className="hidden items-center gap-1 text-[11px] text-muted-foreground md:flex" aria-live="polite">
            {saveState === "saving" ? (
              <LoaderIcon className="size-3 animate-spin" />
            ) : saveState === "saved" ? (
              <CheckIcon className="size-3 text-emerald-500" />
            ) : (
              <XIcon className="size-3 text-destructive" />
            )}
            {saveState === "error" ? "Not saved" : saveState === "saving" ? "Saving…" : "Saved"}
          </span>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Projects" onClick={() => setProjectsOpen(true)}>
                  <FolderIcon />
                </Button>
              }
            />
            <TooltipContent>Projects</TooltipContent>
          </Tooltip>
        </div>

        <div className="mx-auto hidden items-center gap-0.5 rounded-lg bg-muted p-0.5 md:flex" role="radiogroup" aria-label="Preview device">
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const Icon = d === "desktop" ? MonitorIcon : d === "tablet" ? TabletIcon : SmartphoneIcon;
            return (
              <Tooltip key={d}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      role="radio"
                      aria-checked={device === d}
                      aria-label={DEVICES[d].label}
                      onClick={() => setDevice(d)}
                      className={cn(
                        "flex h-7 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
                        device === d && "bg-background text-foreground shadow-sm",
                      )}
                    >
                      <Icon className="size-4" />
                    </button>
                  }
                />
                <TooltipContent>
                  {DEVICES[d].label} {d !== "desktop" && `· ${DEVICES[d].width}×${DEVICES[d].height}`}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* language.css spreads the groups of a header. This bar is full, and needs the room for the button of the design. Below 380 px the home page has it. */}
        <div className="ms-auto flex items-center gap-0.5 max-[1050px]:gap-0.5! max-[390px]:px-0! max-[379px]:[&_.ld-design]:hidden! md:ms-0">
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Undo" disabled={!canUndo} onClick={undo} />}>
              <Undo2Icon />
            </TooltipTrigger>
            <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Redo" disabled={!canRedo} onClick={redo} />}>
              <Redo2Icon />
            </TooltipTrigger>
            <TooltipContent>Redo (Ctrl+Shift+Z)</TooltipContent>
          </Tooltip>
          <div className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <SimMenu sim={sim} setSim={setSim} onReplay={() => setNonce((n) => n + 1)} disabled={!config.countdown.enabled} />
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Full-screen preview" onClick={() => setFullscreen(true)} />}>
              <Maximize2Icon />
            </TooltipTrigger>
            <TooltipContent>Full-screen preview</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Open in new tab" className="hidden sm:inline-flex" onClick={openInTab} />}>
              <ExternalLinkIcon />
            </TooltipTrigger>
            <TooltipContent>Open exported page in a new tab</TooltipContent>
          </Tooltip>
          <LanguageMenu />
          <ThemeToggle className="hidden size-7 sm:inline-flex" />
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button size="sm" aria-label="Export" className="ms-1 gap-1.5" />}>
              <DownloadIcon /> <span className="hidden sm:inline">Export</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Publish your page</DropdownMenuLabel>
                <DropdownMenuItem onClick={doDownloadZip}>
                  <FileArchiveIcon />
                  <div className="grid">
                    <span>Download ZIP</span>
                    <span className="text-[11px] text-muted-foreground">HTML, CSS, JS, assets & deploy guide</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={doDownloadHtml}>
                  <FileCodeIcon />
                  <div className="grid">
                    <span>Download single HTML</span>
                    <span className="text-[11px] text-muted-foreground">Everything inlined in one file</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void doCopy()}>
                  <CopyIcon /> Copy HTML
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCodeOpen(true)}>
                  <CodeIcon /> View code
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>Project</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => downloadProjectJson(config)}>
                  <FileJsonIcon /> Export project (.json)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => importInput.current?.click()}>
                  <UploadIcon /> Import project…
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <input ref={importInput} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void importJson(e.target.files?.[0])} />
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            "flex min-h-0 w-full shrink-0 flex-col border-e bg-background lg:flex lg:w-[380px]",
            mobileView === "edit" ? "flex" : "hidden",
          )}
        >
          <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="flex min-h-0 flex-1 flex-col gap-0">
            <div className="border-b p-2">
              <TabsList className="grid h-auto min-h-9 w-full grid-cols-3">
                <TabsTrigger value="content" className="min-h-8 gap-1 whitespace-normal text-xs [overflow-wrap:anywhere]">
                  <PencilLineIcon className="size-3.5" /> Content
                </TabsTrigger>
                <TabsTrigger value="design" className="min-h-8 gap-1 whitespace-normal text-xs [overflow-wrap:anywhere]">
                  <PaletteIcon className="size-3.5" /> Design
                </TabsTrigger>
                <TabsTrigger value="settings" className="min-h-8 gap-1 whitespace-normal text-xs [overflow-wrap:anywhere]">
                  <Settings2Icon className="size-3.5" /> SEO & site
                </TabsTrigger>
              </TabsList>
            </div>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
              <TabsContent value="content">
                <ContentPanel />
              </TabsContent>
              <TabsContent value="design">
                <DesignPanel onBrowseTemplates={() => setTemplateDialog("apply")} />
              </TabsContent>
              <TabsContent value="settings">
                <SettingsPanel onExportJson={() => downloadProjectJson(config)} onImportJson={() => importInput.current?.click()} />
              </TabsContent>
            </div>
          </Tabs>
        </aside>

        <main
          className={cn(
            "bg-dots relative min-w-0 flex-1 flex-col bg-muted/40 lg:flex",
            mobileView === "preview" ? "flex" : "hidden",
          )}
          aria-label="Preview"
        >
          <PreviewFrame config={previewConfig} device={device} simulateFrom={simulateFrom} nonce={nonce} className="flex-1" />
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border bg-background/90 px-3 py-1 text-[11px] text-muted-foreground shadow-sm backdrop-blur">
              <span className="font-medium text-foreground">{DEVICES[device].label}</span>
              {sim !== "live" && config.countdown.enabled && (
                <>
                  <span className="h-3 w-px bg-border" />
                  <TimerIcon className="size-3 text-primary" />
                  <span translate="no">{translate(sim === "expired" ? "Simulating expired state" : sim === "10s" ? "Simulating last 10 seconds" : "Simulating last minute")}</span>
                  <button type="button" className="font-medium text-primary hover:underline" onClick={() => setNonce((n) => n + 1)}>
                    Replay
                  </button>
                  <button type="button" className="hover:text-foreground" onClick={() => setSim("live")}>
                    Stop
                  </button>
                </>
              )}
              {formHidden && (
                <>
                  <span className="h-3 w-px bg-border" />
                  <span className="text-amber-600 dark:text-amber-400">
                    {config.form.endpoint.trim() ? "Signup form hidden — invalid endpoint" : "Form hidden: no endpoint"}
                  </span>
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Mobile switcher */}
      <div className="flex shrink-0 border-t p-1.5 lg:hidden">
        <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
          {(["edit", "preview"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setMobileView(v)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium text-muted-foreground",
                mobileView === v && "bg-background text-foreground shadow-sm",
              )}
            >
              {v === "edit" ? <PencilLineIcon className="size-4" /> : <EyeIcon className="size-4" />}
              {v === "edit" ? "Edit" : "Preview"}
            </button>
          ))}
        </div>
      </div>

      {fullscreen && (
        <FullscreenPreview
          config={previewConfig}
          device={device}
          setDevice={setDevice}
          simulateFrom={simulateFrom}
          nonce={nonce}
          sim={sim}
          setSim={setSim}
          onReplay={() => setNonce((n) => n + 1)}
          onClose={() => setFullscreen(false)}
          formHidden={formHidden}
        />
      )}

      <TemplateDialog
        open={templateDialog !== null}
        onOpenChange={(o) => !o && setTemplateDialog(null)}
        currentId={config.templateId}
        onApply={applyTemplate}
        firstRun={templateDialog === "new"}
      />
      <ProjectsDialog
        open={projectsOpen}
        onOpenChange={setProjectsOpen}
        projects={projects}
        currentId={session.id}
        usage={projectsOpen ? storageUsage() : 0}
        onNew={() => {
          setProjectsOpen(false);
          setTemplateDialog("new");
        }}
        onOpen={(id) => {
          const cfg = loadProject(id);
          if (!cfg) return toast.error("This project could not be loaded.");
          setProjectsOpen(false);
          switchTo({ id, name: projects.find((p) => p.id === id)?.name ?? translate("Project"), config: cfg, firstRun: false });
        }}
        onDuplicate={(id) => {
          const cfg = id === session.id ? config : loadProject(id);
          if (!cfg) return;
          const copyName = translate("Copy of {name}", { name: id === session.id ? name : (projects.find((p) => p.id === id)?.name ?? translate("Project")) });
          try {
            saveProject(createProjectId(), copyName, cfg);
            persist(config, name);
            toast.success("Project duplicated");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not duplicate");
          }
        }}
        onDelete={(id) => {
          deleteProject(id);
          const rest = listProjects();
          setProjects(rest);
          if (id === session.id) {
            const next = rest[0] ? loadProject(rest[0].id) : null;
            setProjectsOpen(false);
            onSwitch(next && rest[0] ? { id: rest[0].id, name: rest[0].name, config: next, firstRun: false } : newSession("gradient", true));
          }
          toast.success("Project deleted");
        }}
        onRename={(id, newName) => {
          if (id === session.id) setName(newName);
          else {
            renameProject(id, newName);
            setProjects(listProjects());
          }
        }}
      />
      <CodeDialog open={codeOpen} onOpenChange={setCodeOpen} config={config} />
    </div>
  );
}

/* --------------------------------------------------------------- sim menu */

function SimMenu({ sim, setSim, onReplay, disabled }: { sim: SimMode; setSim: (s: SimMode) => void; onReplay: () => void; disabled: boolean }) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Countdown simulation" disabled={disabled} className={cn(sim !== "live" && "text-primary")} />
              }
            />
          }
        >
          <TimerIcon />
        </TooltipTrigger>
        <TooltipContent>{disabled ? "Enable the countdown to simulate it" : "Countdown simulation"}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Simulate the countdown</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={sim} onValueChange={(v) => setSim(v as SimMode)}>
            <DropdownMenuRadioItem value="live">Real time</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="65s">Last minute</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="10s">Last 10 seconds</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="expired">After it ends</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onReplay}>
          <RotateCcwIcon /> Replay from start
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------------------------------------- fullscreen */

function FullscreenPreview({
  config,
  device,
  setDevice,
  simulateFrom,
  nonce,
  sim,
  setSim,
  onReplay,
  onClose,
  formHidden,
}: {
  config: PageConfig;
  device: Device;
  setDevice: (d: Device) => void;
  simulateFrom: number | null;
  nonce: number;
  sim: SimMode;
  setSim: (s: SimMode) => void;
  onReplay: () => void;
  onClose: () => void;
  formHidden: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-neutral-950" role="dialog" aria-modal="true" aria-label="Full-screen preview">
      <div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 text-white">
        <EyeIcon className="size-4 text-white/60" />
        <span className="min-w-0 truncate text-sm font-medium">Preview</span>
        <span className="hidden min-w-0 truncate text-xs text-white/50 lg:inline">— exactly what visitors will see</span>
        <div className="mx-auto flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5">
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const Icon = d === "desktop" ? MonitorIcon : d === "tablet" ? TabletIcon : SmartphoneIcon;
            return (
              <button
                key={d}
                type="button"
                aria-label={DEVICES[d].label}
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={cn("flex h-7 w-9 items-center justify-center rounded-md text-white/60 hover:text-white", device === d && "bg-white/20 text-white")}
              >
                <Icon className="size-4" />
              </button>
            );
          })}
        </div>
        {config.countdown.enabled && (
          <div className="hidden items-center gap-1 sm:flex">
            {(["live", "10s", "expired"] as SimMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSim(m)}
                className={cn("rounded-md px-2 py-1 text-xs text-white/60 hover:text-white", sim === m && "bg-white/15 text-white")}
              >
                {m === "live" ? "Live" : m === "10s" ? "Last 10s" : "Ended"}
              </button>
            ))}
            <button type="button" onClick={onReplay} className="rounded-md p-1.5 text-white/60 hover:text-white" aria-label="Replay simulation">
              <PlayIcon className="size-3.5" />
            </button>
          </div>
        )}
        <Button variant="ghost" size="icon-sm" className="text-white hover:bg-white/10 hover:text-white" aria-label="Close preview (Esc)" onClick={onClose}>
          <XIcon />
        </Button>
      </div>
      {formHidden && (
        <p className="bg-amber-500/15 px-3 py-1 text-center text-xs text-amber-200">
            {config.form.endpoint.trim() ? "Signup form hidden — invalid endpoint" : "The signup form is hidden because no form endpoint is configured."}
          </p>
      )}
      <PreviewFrame config={config} device={device} simulateFrom={simulateFrom} nonce={nonce} notices={false} padding={device === "desktop" ? 0 : 24} className="flex-1" />
    </div>
  );
}
