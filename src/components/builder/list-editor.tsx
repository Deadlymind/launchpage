"use client";
import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { plural, t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { Sortable } from "./sortable";

interface Props<T> {
  items: readonly T[];
  nameOf: (item: T) => string;
  onChange: (items: T[]) => void;
  max: number;
  addLabel: string;
  /** Adds an entry. Without it there is no button, for lists that are filled in another way. */
  onAdd?: () => void;
  empty?: string;
  children: (item: T, change: (values: Partial<T>, label: string) => void) => ReactNode;
  /** Changes one entry. */
  onEdit: (id: string, values: Partial<T>, label: string) => void;
}

/** Entries that can be written, moved, removed and added. */
export function ListEditor<T extends { id: string }>({ items, nameOf, onChange, onEdit, max, addLabel, onAdd, empty, children }: Props<T>) {
  useLocale();
  const full = items.length >= max;
  return (
    <div className="list-editor">
      {items.length ? (
        <Sortable items={items} nameOf={nameOf} onOrder={onChange}>
          {(item, handle) => (
            <div className="entry">
              <div className="entry-side">
                {handle}
                <button type="button" className="icon-button" aria-label={t("Remove {name}", { name: nameOf(item) })} title={t("Remove")} onClick={() => onChange(items.filter((one) => one.id !== item.id))}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="entry-fields">{children(item, (values, label) => onEdit(item.id, values, `${item.id}.${label}`))}</div>
            </div>
          )}
        </Sortable>
      ) : empty ? (
        <p className="hint">{t(empty)}</p>
      ) : null}
      {onAdd ? (
        <button type="button" className="btn btn-wide" disabled={full} onClick={onAdd}>
          <Plus size={18} aria-hidden="true" />
          <span>{t(addLabel)}</span>
        </button>
      ) : null}
      {full && onAdd ? <p className="hint">{plural(max, "There is room for {count}.", "There is room for {count}.")}</p> : null}
    </div>
  );
}
