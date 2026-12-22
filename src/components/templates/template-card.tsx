"use client";

import { useMemo } from "react";
import { TemplateThumb } from "@/components/preview/preview-frame";
import { Badge } from "@/components/ui/badge";
import { configFromTemplate, type Template } from "@/lib/templates";
import { PAGE_TYPES } from "@/lib/defaults";
import { cn } from "@/lib/utils";

export function TemplateCard({
  template,
  onSelect,
  active,
  action = "Use template",
}: {
  template: Template;
  onSelect: () => void;
  active?: boolean;
  action?: string;
}) {
  const config = useMemo(() => {
    const c = configFromTemplate(template.id);
    // Show the form in thumbnails without requiring an endpoint.
    c.form.endpoint = "https://example.com/subscribe";
    return c;
  }, [template.id]);
  const type = PAGE_TYPES.find((p) => p.id === template.pageType);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border bg-card text-left shadow-xs transition-all outline-none hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "ring-2 ring-primary",
      )}
    >
      <div className="relative">
        <TemplateThumb config={config} />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/30 group-hover:opacity-100">
          <span className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black shadow">{action}</span>
        </div>
      </div>
      <div className="flex items-start justify-between gap-2 border-t p-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{template.name}</p>
          <p className="line-clamp-1 text-xs text-muted-foreground">{template.description}</p>
        </div>
        <Badge variant="secondary" className="h-auto max-w-[45%] shrink-0 whitespace-normal text-center text-[10px] [overflow-wrap:anywhere]">
          {type?.short}
        </Badge>
      </div>
    </button>
  );
}
