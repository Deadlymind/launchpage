"use client";
// Lists that can be put into another order: by dragging a handle, or with the
// arrow keys while the handle has the focus.
import { GripVertical } from "lucide-react";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(Math.max(0, Math.min(list.length - 1, to)), 0, ...next.splice(from, 1));
  return next;
}

interface Props<T> {
  items: readonly T[];
  nameOf: (item: T) => string;
  onOrder: (items: T[]) => void;
  className?: string;
  /** Draws an entry. The handle goes where it fits. */
  children: (item: T, handle: ReactNode, at: number) => ReactNode;
}

export function Sortable<T extends { id: string }>({ items, nameOf, onOrder, className, children }: Props<T>) {
  useLocale();
  const list = useRef<HTMLUListElement>(null);
  /** The order while something is being dragged. The entries stay where they are in the document until it is dropped. */
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);

  const start = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0 || items.length < 2) return;
    event.currentTarget.focus();
    let order = items.map((one) => one.id);
    const before = order.join();
    const row = (one: string) => list.current?.querySelector<HTMLElement>(`:scope > [data-id="${CSS.escape(one)}"]`);
    const move = (now: globalThis.PointerEvent) => {
      now.preventDefault();
      const at = order.indexOf(id);
      const over = order.findIndex((one) => {
        const box = row(one)?.getBoundingClientRect();
        return one !== id && box !== undefined && now.clientY >= box.top && now.clientY <= box.bottom;
      });
      if (over < 0) return;
      // Entries differ in height: they change places only once the pointer is past the middle.
      const box = row(order[over])?.getBoundingClientRect();
      const middle = box ? (box.top + box.bottom) / 2 : 0;
      if (over > at ? now.clientY < middle : now.clientY > middle) return;
      order = moved(order, at, over);
      setDrag({ id, order });
    };
    const stop = (now: globalThis.PointerEvent | KeyboardEvent) => {
      if (now instanceof KeyboardEvent && now.key !== "Escape") return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", stop, true);
      setDrag(null);
      if (now.type === "pointerup" && order.join() !== before) onOrder(order.flatMap((one) => items.find((item) => item.id === one) ?? []));
      if (now.type === "keydown") now.stopPropagation();
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", stop, true);
    setDrag({ id, order });
  };

  const step = (id: string, by: number) => {
    const at = items.findIndex((one) => one.id === id);
    if (at + by < 0 || at + by >= items.length) return;
    onOrder(moved(items, at, at + by));
    // The entry may have been taken out of the document and put in again.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`:scope > [data-id="${CSS.escape(id)}"] .handle`)?.focus());
  };

  return (
    <ul ref={list} className={`sortable ${className ?? ""}`} data-dragging={drag ? true : undefined}>
      {items.map((item, at) => (
        <li key={item.id} data-id={item.id} data-held={drag?.id === item.id || undefined} style={drag ? { order: drag.order.indexOf(item.id) } : undefined}>
          {children(
            item,
            <button
              type="button"
              className="handle"
              aria-label={t("Move {name}", { name: nameOf(item) })}
              title={t("Drag, or press the arrow keys")}
              onPointerDown={(event) => start(event, item.id)}
              onKeyDown={(event) => {
                const by = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                if (!by) return;
                event.preventDefault();
                event.stopPropagation();
                step(item.id, by);
              }}
            >
              <GripVertical size={18} aria-hidden="true" />
            </button>,
            at,
          )}
        </li>
      ))}
    </ul>
  );
}
