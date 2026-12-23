"use client";
import { ImagePlus, Trash2 } from "lucide-react";
import { type DragEvent, type ReactNode, useId, useRef, useState } from "react";
import { t } from "@/i18n";
import { readableSize, toast } from "@/kit";
import { readImage } from "@/lib/assets";
import { bytesOf } from "@/lib/checks";
import type { Asset } from "@/lib/types";
import { useLocale } from "@/use-locale";

interface Props {
  label: string;
  asset: Asset | null;
  onChange: (asset: Asset | null) => void;
  /** Longest side in pixels. A larger picture is made smaller. */
  most: number;
  hint?: ReactNode;
  accept?: string;
  place?: string;
  small?: boolean;
}

/** A picture to choose, to drop, to replace and to remove. */
export function PictureField({ label, asset, onChange, most, hint, accept = "image/*", place, small }: Props) {
  useLocale();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const take = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await readImage(file, most));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not read file"));
    } finally {
      setBusy(false);
    }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void take(event.dataTransfer.files[0]);
  };

  return (
    <div className="field" onDragOver={(event) => (event.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)} onDrop={drop}>
      <div className="field-name">
        <span id={id}>{t(label)}</span>
      </div>
      <div className={`picture-field${small ? " picture-small" : ""}`} data-over={over || undefined}>
        {asset ? (
          // eslint-disable-next-line @next/next/no-img-element -- a picture of the visitor, kept inside the page
          <img src={asset.dataUrl} alt="" />
        ) : null}
        <div>
          <button type="button" className="btn" data-place={place} aria-labelledby={`${id} ${id}-do`} disabled={busy} onClick={() => input.current?.click()}>
            <ImagePlus size={18} aria-hidden="true" />
            <span id={`${id}-do`}>{busy ? t("Reading…") : asset ? t("Replace") : t("Choose a picture")}</span>
          </button>
          {asset ? (
            <button type="button" className="icon-button" aria-label={t("Remove {name}", { name: t(label) })} title={t("Remove")} onClick={() => onChange(null)}>
              <Trash2 size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {asset ? (
          <p className="hint picture-name" data-user-content="">
            <bdi>{asset.name}</bdi> <span className="num">{readableSize(bytesOf(asset.dataUrl))}</span>
          </p>
        ) : null}
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
      <input ref={input} type="file" hidden accept={accept} onChange={(event) => (void take(event.target.files?.[0]), (event.target.value = ""))} />
    </div>
  );
}
