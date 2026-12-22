"use client";

import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { useState } from "react";
import { CopyIcon, FolderOpenIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { ProjectMeta } from "@/lib/types";
import { getTemplate } from "@/lib/templates";
import { useNow } from "@/hooks/use-client";

function ago(ts: number, now: number, lang: string) {
  if (!now) return "";
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return "just now";
  if (lang !== "en" && s < 86400) {
    const unit = s < 3600 ? "minute" : "hour";
    return new Intl.RelativeTimeFormat(lang, { style: "short" }).format(-Math.floor(s / (unit === "minute" ? 60 : 3600)), unit);
  }
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(ts).toLocaleDateString(lang);
}

export function ProjectsDialog({
  open,
  onOpenChange,
  projects,
  currentId,
  usage,
  onOpen,
  onNew,
  onDuplicate,
  onDelete,
  onRename,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectMeta[];
  currentId: string;
  usage: number;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
}) {
  const lang = useLocale();
  const now = useNow();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const usageMb = usage / 1024 / 1024;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Your projects</DialogTitle>
          <DialogDescription>Saved in this browser&apos;s local storage. Export a JSON file to keep a backup.</DialogDescription>
        </DialogHeader>
        <Button onClick={onNew} className="w-full">
          <PlusIcon /> New project
        </Button>
        <div className="scrollbar-thin -mx-1 grid max-h-[50vh] grid-cols-1 gap-1.5 overflow-y-auto px-1">
          {projects.map((p) => {
            const template = getTemplate(p.templateId);
            const isCurrent = p.id === currentId;
            return (
              <div key={p.id} className="flex items-center gap-3 rounded-lg border p-2.5">
                <div className="flex h-9 w-9 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
                  {template.swatch.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  {editing === p.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRename(p.id, draft.trim() || p.name);
                        setEditing(null);
                      }}
                    >
                      <Input autoFocus dir="auto" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => setEditing(null)} className="h-7 text-sm" />
                    </form>
                  ) : (
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
                      <bdi translate="no" className="max-w-full min-w-0 truncate">{p.name}</bdi>
                      {isCurrent && <Badge className="h-4 shrink-0 px-1.5 text-[10px]">Open</Badge>}
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    {template.name} · {ago(p.updatedAt, now, lang)}
                  </p>
                </div>
                {confirmDelete === p.id ? (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground">Delete?</span>
                    <Button
                      size="xs"
                      variant="destructive"
                      onClick={() => {
                        onDelete(p.id);
                        setConfirmDelete(null);
                      }}
                    >
                      Delete
                    </Button>
                    <Button size="xs" variant="ghost" onClick={() => setConfirmDelete(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5">
                    {!isCurrent && (
                      <Button size="icon-sm" variant="ghost" translate="no" aria-label={t("Open {name}", { name: p.name })} onClick={() => onOpen(p.id)}>
                        <FolderOpenIcon />
                      </Button>
                    )}
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      translate="no" aria-label={t("Rename {name}", { name: p.name })}
                      onClick={() => {
                        setDraft(p.name);
                        setEditing(p.id);
                      }}
                    >
                      <PencilIcon />
                    </Button>
                    <Button size="icon-sm" variant="ghost" translate="no" aria-label={t("Duplicate {name}", { name: p.name })} onClick={() => onDuplicate(p.id)}>
                      <CopyIcon />
                    </Button>
                    <Button size="icon-sm" variant="ghost" translate="no" aria-label={t("Delete {name}", { name: p.name })} className="hover:text-destructive" onClick={() => setConfirmDelete(p.id)}>
                      <Trash2Icon />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="grid gap-1">
          <div className="flex flex-wrap justify-between gap-x-2 text-[11px] text-muted-foreground">
            <span>Browser storage used</span>
            <span className="tabular-nums">{usageMb.toLocaleString(lang, { maximumFractionDigits: 2, minimumFractionDigits: 2 })} MB of ~5 MB</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (usageMb / 5) * 100)}%` }} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
