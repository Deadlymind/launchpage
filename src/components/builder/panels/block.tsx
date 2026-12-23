"use client";
// The sections below the first screen: one panel for all kinds, and the shelf to take a new one from.
import { ImagePlus } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { readImage } from "@/lib/assets";
import { BLOCKS, blockInfo, type FieldInfo, newBlock, newItem } from "@/lib/blocks";
import { LIMITS } from "@/lib/normalize";
import type { Sheet } from "@/lib/render/still";
import type { Block, BlockItem, BlockKind, Tone } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk } from "../desk";
import { Choice, Switch, Text, Words } from "../fields";
import { ListEditor } from "../list-editor";
import { PictureField } from "../picture-field";
import { Picture } from "../pictures";

const PICTURE_SIZE = 1600;

export function BlockPanel({ block }: { block: Block }) {
  useLocale();
  const { edit } = useDesk();
  const info = blockInfo(block.kind);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  /** Changes this section, whatever the others have become in the meantime. */
  const update = (next: (block: Block) => Block, label?: string) => edit((now) => ({ ...now, blocks: now.blocks.map((one) => (one.id === block.id ? next(one) : one)) }), label);
  const set = (values: Partial<Block>, label?: string) => update((one) => ({ ...one, ...values }), label);
  const change = (id: string, values: Partial<BlockItem>, label: string) => update((one) => ({ ...one, items: one.items.map((item) => (item.id === id ? { ...item, ...values } : item)) }), label);

  const add = async (files: readonly File[]) => {
    setBusy(true);
    const room = LIMITS.items - block.items.length;
    const items: BlockItem[] = [];
    const refused: string[] = [];
    // One after the other: a phone has no memory for twenty large photos at the same time.
    for (const file of files.slice(0, room)) {
      try {
        items.push(newItem({ image: await readImage(file, PICTURE_SIZE) }));
      } catch (error) {
        refused.push(`${file.name}: ${error instanceof Error ? error.message : t("Could not read file")}`);
      }
    }
    setBusy(false);
    if (items.length) update((one) => ({ ...one, items: [...one.items, ...items].slice(0, LIMITS.items) }));
    if (files.length > room) toast(t("There is room for {count}.", { count: LIMITS.items }));
    for (const line of refused.slice(0, 3)) toast.error(line);
  };

  const field = (item: BlockItem, { field: name, label, long, hint }: FieldInfo) =>
    name === "url" ? (
      <Text key={name} label={label} code place={`item.${item.id}.url`} value={item.url} placeholder="https://" onChange={(url) => change(item.id, { url }, `${item.id}.url`)} />
    ) : (
      <Words key={name} place={`item.${item.id}.${name}`} label={label} long={long} max={long ? 2000 : 300} hint={hint ? t(hint) : undefined} />
    );
  const nameOf = (item: BlockItem) => item.title.trim() || item.text.trim().slice(0, 40) || t(info.entry);

  return (
    <>
      <Words place={`block.${block.id}.title`} label="Heading" max={200} hint={block.kind === "quote" ? t("Leave empty to hide.") : undefined} />
      <Words place={`block.${block.id}.text`} label={block.kind === "text" ? "Text" : "Text under the heading"} long max={block.kind === "text" ? 20_000 : 2000} hint={block.kind === "text" ? t("An empty line begins a new paragraph.") : undefined} />
      <Choice<Tone>
        label="Ground"
        value={block.tone}
        onChange={(tone) => set({ tone })}
        options={[
          { value: "page", label: "Like the page" },
          { value: "tint", label: "Tinted" },
          { value: "accent", label: "Accent colour" },
        ]}
      />
      {info.fields.length ? (
        <ListEditor
          items={block.items}
          nameOf={nameOf}
          max={LIMITS.items}
          addLabel={info.add}
          onAdd={info.picture === "must" ? undefined : () => set({ items: [...block.items, newItem()] })}
          onChange={(items) => set({ items })}
          onEdit={change}
          empty={info.picture === "must" ? "No pictures yet." : undefined}
        >
          {(item, now) => (
            <>
              {info.picture ? <PictureField label="Picture" small asset={item.image} most={PICTURE_SIZE} onChange={(image) => now({ image }, "image")} /> : null}
              {info.fields.map((one) => field(item, one))}
              {block.kind === "prices" ? <Switch label="Stands out" checked={item.strong} onChange={(strong) => now({ strong }, "strong")} /> : null}
            </>
          )}
        </ListEditor>
      ) : null}
      {info.picture === "must" ? (
        <>
          <button type="button" className="btn btn-wide" disabled={busy || block.items.length >= LIMITS.items} onClick={() => input.current?.click()}>
            <ImagePlus size={18} aria-hidden="true" />
            <span>{busy ? t("Reading…") : t(info.add)}</span>
          </button>
          {block.items.length >= LIMITS.items ? <p className="hint">{t("There is room for {count}.", { count: LIMITS.items })}</p> : null}
          <input ref={input} type="file" hidden multiple accept="image/*" onChange={(event) => (void add([...(event.target.files ?? [])]), (event.target.value = ""))} />
        </>
      ) : null}
    </>
  );
}

const shelf: Sheet = { width: 1000, height: 460 };
/** Only the section, without the first screen above it and the footer below. */
const alone = ".lp-first,.lp-footer,.lp-bg{display:none!important}.lp-block{padding-block:44px!important}";

export function AddPanel() {
  const lang = useLocale();
  const { config, edit, open } = useDesk();
  const later = useDeferredValue(config);
  const samples = useMemo(() => {
    void lang; // The examples are written in the language of the visitor.
    return BLOCKS.map(({ kind }) => newBlock(kind));
  }, [lang]);
  const pages = useMemo(() => samples.map(({ block }) => ({ ...later, blocks: [block] })), [samples, later]);
  const add = (kind: BlockKind) => {
    const { block, samples: texts } = newBlock(kind);
    edit((now) => ({ config: { ...now, blocks: [...now.blocks, block] }, samples: texts }));
    open(`block.${block.id}`);
  };
  return (
    <ul className="shelf">
      {BLOCKS.map(({ kind, label, description }, at) => (
        <li key={kind}>
          <button type="button" onClick={() => add(kind)}>
            {kind === "pictures" ? (
              <span className="picture shelf-pictures" aria-hidden="true">
                <ImagePlus size={30} />
              </span>
            ) : (
              <Picture config={pages[at]} sheet={shelf} css={alone} />
            )}
            <strong>{t(label)}</strong>
            <span>{t(description)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
