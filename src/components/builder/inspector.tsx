"use client";
// What belongs to the chosen part of the page.
import { ArrowLeft, Trash2 } from "lucide-react";
import { type ComponentType, useEffect, useRef } from "react";
import { t } from "@/i18n";
import { hasSwitch, isOn, partName, switched } from "@/lib/outline";
import { useLocale } from "@/use-locale";
import { useDesk } from "./desk";
import { AddPanel, BlockPanel } from "./panels/block";
import { CountdownPanel } from "./panels/countdown";
import { FormPanel } from "./panels/form";
import { ButtonsPanel, SocialPanel } from "./panels/links";
import { BackgroundPanel, ColoursPanel, LayoutPanel, TemplatePanel, TypePanel } from "./panels/look";
import { SearchPanel } from "./panels/search";
import { BrandPanel, ContactPanel, FooterPanel, HighlightsPanel, IntroPanel, PricePanel, ProgressPanel, StatusPanel } from "./panels/words";

const PANELS: Record<string, ComponentType> = {
  brand: BrandPanel,
  intro: IntroPanel,
  status: StatusPanel,
  price: PricePanel,
  countdown: CountdownPanel,
  progress: ProgressPanel,
  form: FormPanel,
  highlights: HighlightsPanel,
  buttons: ButtonsPanel,
  contact: ContactPanel,
  social: SocialPanel,
  footer: FooterPanel,
  template: TemplatePanel,
  colours: ColoursPanel,
  type: TypePanel,
  background: BackgroundPanel,
  layout: LayoutPanel,
  search: SearchPanel,
};

export interface Jump {
  field: string;
  /** Another number for each jump, so that the same field can be asked for twice. */
  turn: number;
}

export function Inspector({ jump, onBack }: { jump: Jump | null; onBack?: () => void }) {
  useLocale();
  const { config, part, edit, drop } = useDesk();
  const root = useRef<HTMLElement>(null);
  const on = isOn(config, part);
  const block = config.blocks.find((one) => `block.${one.id}` === part);
  const Panel = PANELS[part];

  // Another part starts at its top.
  useEffect(() => {
    root.current?.querySelector(".inspector-body")?.scrollTo({ top: 0 });
  }, [part]);
  useEffect(() => {
    if (!jump) return;
    const field = root.current?.querySelector<HTMLElement>(`[data-place="${CSS.escape(jump.field)}"]`);
    field?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  }, [jump]);

  return (
    <section ref={root} className="inspector-in" aria-labelledby="inspector-title">
      <header>
        {onBack ? (
          <button type="button" className="icon-button" aria-label={t("Back to the contents")} title={t("Back to the contents")} onClick={onBack}>
            <ArrowLeft size={20} className="points-back" aria-hidden="true" />
          </button>
        ) : null}
        <h2 id="inspector-title" data-user-content={block?.title.trim() ? "" : undefined}>
          {part === "add" ? t("Add a section") : partName(config, part)}
        </h2>
        {block ? (
          <button type="button" className="icon-button" aria-label={t("Delete the section")} title={t("Delete the section")} onClick={() => drop(block.id)}>
            <Trash2 size={19} aria-hidden="true" />
          </button>
        ) : null}
        {hasSwitch(part) ? <input type="checkbox" role="switch" aria-label={t("Show {name}", { name: partName(config, part) })} checked={on} onChange={(event) => edit(switched(part, event.target.checked))} /> : null}
      </header>
      <div className="inspector-body" key={part}>
        {on || !hasSwitch(part) ? null : <p className="hint">It is not on the page now. What you wrote stays here.</p>}
        {part === "add" ? <AddPanel /> : block ? <BlockPanel block={block} /> : Panel ? <Panel /> : null}
      </div>
    </section>
  );
}
