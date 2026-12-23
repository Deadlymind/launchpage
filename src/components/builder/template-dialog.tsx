"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { TemplateCard } from "@/components/templates/template-card";
import { TEMPLATES } from "@/lib/templates";
import { PAGE_TYPES } from "@/lib/defaults";
import { cn } from "@/lib/utils";

export function TemplateDialog({
  open,
  onOpenChange,
  currentId,
  onApply,
  firstRun = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentId: string;
  onApply: (templateId: string, replaceContent: boolean) => void;
  firstRun?: boolean;
}) {
  const [replace, setReplace] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const list = filter === "all" ? TEMPLATES : TEMPLATES.filter((t) => t.pageType === filter);
  const usedTypes = PAGE_TYPES.filter((p) => TEMPLATES.some((t) => t.pageType === p.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* On a first visit it leaves the bar at the top free, where the button for the other design is. */}
      <DialogContent className={cn("flex flex-col gap-0 p-0 sm:max-w-6xl", firstRun ? "max-h-[min(90vh,calc(100dvh-7.5rem))]" : "max-h-[90vh]")}>
        <DialogHeader className="border-b p-5 pb-4">
          <DialogTitle className="text-lg">{firstRun ? "Pick a template to start" : "Templates"}</DialogTitle>
          <DialogDescription>
            {firstRun
              ? "Every template is fully editable. You can switch at any time without losing your work."
              : "Apply a template's design to your page. Your uploads, links and settings are kept."}
          </DialogDescription>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1">
              {[{ id: "all", short: "All" }, ...usedTypes].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFilter(p.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-muted",
                    filter === p.id && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                  )}
                >
                  {p.short}
                </button>
              ))}
            </div>
            {!firstRun && (
              <div className="flex items-center gap-2">
                <Switch id="tpl-replace" checked={replace} onCheckedChange={setReplace} />
                <Label htmlFor="tpl-replace" className="text-xs">
                  Also replace text with the template&apos;s sample content
                </Label>
              </div>
            )}
          </div>
        </DialogHeader>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              active={!firstRun && t.id === currentId}
              action={firstRun ? "Start with this" : "Apply"}
              onSelect={() => onApply(t.id, firstRun || replace)}
            />
          ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
