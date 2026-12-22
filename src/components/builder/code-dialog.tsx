"use client";

import { useLocale } from "@/use-locale";
import { t } from "@/i18n";
import { useMemo, useState } from "react";
import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { PageConfig } from "@/lib/types";
import { copyText, downloadHtml, standaloneHtml } from "@/lib/export";

export function CodeDialog({ open, onOpenChange, config }: { open: boolean; onOpenChange: (o: boolean) => void; config: PageConfig }) {
  const lang = useLocale();
  const html = useMemo(() => (open ? standaloneHtml(config) : ""), [open, config, lang]);
  const [copied, setCopied] = useState(false);
  const size = (new Blob([html]).size / 1024).toLocaleString(lang, {
    style: "unit", unit: "kilobyte", minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  const [before, after] = t("Save this code as {file} and upload it to your host. The file includes CSS, JavaScript and images ({size}).", { size }).split("{file}");
  // Keep the code view responsive even with large inline images.
  const shown = html.replace(/data:([a-z0-9.+/-]+);base64,[A-Za-z0-9+/=]{200,}/gi, (_m, mime) => `data:${mime};base64,…(${t("embedded file")})…`);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Standalone HTML</DialogTitle>
          <DialogDescription>
            <span translate="no">{before}<code dir="ltr">index.html</code>{after}</span>
          </DialogDescription>
        </DialogHeader>
        <pre dir="ltr" className="scrollbar-thin min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/50 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all">
          {shown}
        </pre>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => downloadHtml(config)}>
            <DownloadIcon /> Download .html
          </Button>
          <Button
            onClick={async () => {
              try {
                await copyText(html);
                setCopied(true);
                toast.success("HTML copied to clipboard");
                setTimeout(() => setCopied(false), 1800);
              } catch {
                toast.error("Clipboard access was blocked by the browser.");
              }
            }}
          >
            {copied ? <CheckIcon /> : <CopyIcon />} {copied ? "Copied" : "Copy full HTML"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
