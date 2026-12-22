"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, ImageUpIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Asset } from "@/lib/types";
import { formatBytes, readImage } from "@/lib/assets";
import { cn } from "@/lib/utils";

export function Field({
  label,
  hint,
  htmlFor,
  aside,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
          {label}
        </Label>
        {aside}
      </div>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
  maxHint,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  type?: string;
  maxHint?: number;
  invalid?: boolean;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      htmlFor={id}
      aside={
        maxHint ? (
          <span className={cn("text-[11px] tabular-nums", value.length > maxHint ? "text-amber-600" : "text-muted-foreground")}>
            {value.length}/{maxHint}
          </span>
        ) : null
      }
    >
      <Input
        id={id}
        type={type}
        dir={type === "email" || type === "tel" || label.includes("URL") ? "ltr" : "auto"}
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-sm"
      />
    </Field>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  hint,
  maxHint,
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: ReactNode;
  maxHint?: number;
  mono?: boolean;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      htmlFor={id}
      aside={
        maxHint ? (
          <span className={cn("text-[11px] tabular-nums", value.length > maxHint ? "text-amber-600" : "text-muted-foreground")}>
            {value.length}/{maxHint}
          </span>
        ) : null
      }
    >
      <Textarea
        id={id}
        value={value}
        dir={mono ? "ltr" : "auto"}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn("min-h-0 resize-y text-sm", mono && "font-mono text-xs")}
      />
    </Field>
  );
}

export function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3 py-0.5">
      <div className="grid gap-0.5">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        {description && <p className="text-[11px] leading-snug text-muted-foreground">{description}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={(v) => onChange(v)} className="mt-0.5" />
    </div>
  );
}

export function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "",
  format,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  format?: (v: number) => string;
}) {
  return (
    <Field
      label={label}
      aside={<span className="text-[11px] text-muted-foreground tabular-nums">{format ? format(value) : `${value}${unit}`}</span>}
    >
      <Slider
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] as number) : (v as number))}
        aria-label={label}
        className="py-1.5"
      />
    </Field>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  hint?: ReactNode;
}) {
  return (
    <Field label={label} hint={hint}>
      <Select items={options} value={value} onValueChange={(v) => v !== null && onChange(v as T)}>
        <SelectTrigger className="min-h-8 w-full whitespace-normal py-1.5 text-sm data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none" aria-label={label}>
          <SelectValue className="min-w-0 text-start [overflow-wrap:anywhere]" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** Native select — better for long lists (time zones, fonts). */
export function NativeSelect({
  id,
  value,
  onChange,
  children,
  className,
  ...rest
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&>option]:bg-popover [&>optgroup]:bg-popover",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: {
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (v: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("grid gap-1 rounded-lg bg-muted p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              active && "bg-background text-foreground shadow-sm",
            )}
          >
            {o.icon}
            <span className="max-w-full text-center [overflow-wrap:anywhere]">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const valid = (v: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
  const expand = (v: string) => (v.length === 4 ? "#" + v.slice(1).split("").map((c) => c + c).join("") : v);
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex h-8 items-center gap-2 rounded-lg border border-input px-1 pr-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
        <label className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-black/10 dark:ring-white/15" style={{ background: value }}>
          <input
            type="color"
            aria-label={`${label} picker`}
            value={valid(value) ? expand(value).slice(0, 7) : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <input
          id={id}
          value={draft ?? value}
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value.trim();
            setDraft(v);
            const withHash = v.startsWith("#") ? v : `#${v}`;
            if (valid(withHash)) onChange(expand(withHash).toLowerCase());
          }}
          onBlur={() => setDraft(null)}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs uppercase outline-none"
        />
      </div>
    </Field>
  );
}

export function ImageField({
  label,
  asset,
  onChange,
  maxSize,
  hint,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml,image/gif",
  previewClassName,
}: {
  label: string;
  asset: Asset | null;
  onChange: (a: Asset | null) => void;
  maxSize: number;
  hint?: ReactNode;
  accept?: string;
  previewClassName?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await readImage(file, maxSize));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <Field label={label} hint={hint}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex items-center gap-3 rounded-lg border border-dashed border-input p-2 transition-colors",
          dragging && "border-primary bg-primary/5",
        )}
      >
        <div className={cn("bg-dots flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/50", previewClassName)}>
          {asset ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={asset.dataUrl} alt="" className="max-h-full max-w-full object-contain" />
          ) : (
            <ImageUpIcon className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {asset ? (
            <>
              <p translate="no" className="truncate text-xs font-medium">{asset.name}</p>
              <p className="text-[11px] text-muted-foreground">{formatBytes(asset.dataUrl)}</p>
            </>
          ) : (
            <p className="text-[11px] leading-snug text-muted-foreground">Drop an image here or click upload</p>
          )}
          <div className="mt-1.5 flex gap-1.5">
            <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? "Processing…" : asset ? "Replace" : "Upload"}
            </Button>
            {asset && (
              <Button type="button" size="xs" variant="ghost" onClick={() => onChange(null)}>
                <XIcon /> Remove
              </Button>
            )}
          </div>
        </div>
        <input ref={input} type="file" accept={accept} className="hidden" onChange={(e) => void handle(e.target.files?.[0])} />
      </div>
    </Field>
  );
}

/** Generic editable list with reorder & delete controls. */
export function ListEditor<T extends { id: string }>({
  items,
  onChange,
  renderItem,
  create,
  addLabel,
  max = 12,
  empty,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
  create: () => T;
  addLabel: string;
  max?: number;
  empty?: string;
}) {
  const move = (index: number, dir: -1 | 1) => {
    const next = items.slice();
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <div className="grid gap-2">
      {items.length === 0 && empty && <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">{empty}</p>}
      {items.map((item, index) => (
        <div key={item.id} className="group grid gap-2 rounded-lg border bg-card p-2.5">
          {renderItem(item, (patch) => onChange(items.map((it) => (it.id === item.id ? { ...it, ...patch } : it))))}
          <div className="flex justify-end gap-0.5">
            <Button type="button" variant="ghost" size="icon-xs" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUpIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-xs" aria-label="Move down" disabled={index === items.length - 1} onClick={() => move(index, 1)}>
              <ArrowDownIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => onChange(items.filter((it) => it.id !== item.id))}
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="outline" size="sm" className="w-full border-dashed" onClick={() => onChange([...items, create()])}>
          <PlusIcon /> {addLabel}
        </Button>
      )}
    </div>
  );
}

export function Callout({ tone = "info", children }: { tone?: "info" | "warning" | "success"; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2 text-[11px] leading-relaxed",
        tone === "info" && "border-sky-500/30 bg-sky-500/5 text-sky-900 dark:text-sky-200",
        tone === "warning" && "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200",
        tone === "success" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200",
      )}
    >
      {children}
    </div>
  );
}
