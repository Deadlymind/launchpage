"use client";
// What the page is made of, from top to bottom: a list to choose from, to put in order and to switch on and off.
import {
  AtSign,
  ChartNoAxesColumnIncreasing,
  CircleQuestionMark,
  Columns2,
  Eye,
  EyeOff,
  Heading,
  History,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  LayoutTemplate,
  ListChecks,
  type LucideIcon,
  Mail,
  Megaphone,
  MousePointerClick,
  Palette,
  PanelBottom,
  Pilcrow,
  Plus,
  Quote,
  Search,
  Share2,
  Stamp,
  Tag,
  Timer,
  Type,
  Users,
  Wallet,
} from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { calm } from "@/lib/hooks";
import { LIMITS } from "@/lib/normalize";
import { hasSwitch, isOn, partName, switched } from "@/lib/outline";
import { applyPageType, PAGE_TYPES } from "@/lib/defaults";
import type { BlockKind, PageType } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk } from "./desk";
import { Pick } from "./fields";
import { Sortable } from "./sortable";

const ICONS: Record<string, LucideIcon> = {
  brand: Stamp,
  intro: Heading,
  status: Megaphone,
  price: Tag,
  countdown: Timer,
  progress: ChartNoAxesColumnIncreasing,
  form: Mail,
  highlights: ListChecks,
  buttons: MousePointerClick,
  contact: AtSign,
  social: Share2,
  footer: PanelBottom,
  template: LayoutTemplate,
  colours: Palette,
  type: Type,
  background: ImageIcon,
  layout: Columns2,
  search: Search,
};
export const BLOCK_ICONS: Record<BlockKind, LucideIcon> = { features: LayoutGrid, questions: CircleQuestionMark, pictures: Images, team: Users, quote: Quote, prices: Wallet, text: Pilcrow };
export const LOOK = ["template", "colours", "type", "background", "layout"] as const;

/** One part of the page: its name opens it, the eye shows or hides it. */
function Row({ part, handle }: { part: string; handle?: ReactNode }) {
  useLocale();
  const { config, part: open, open: go, edit, checks } = useDesk();
  const name = partName(config, part);
  const on = isOn(config, part);
  const block = part.startsWith("block.") ? config.blocks.find((one) => `block.${one.id}` === part) : undefined;
  const Icon = block ? BLOCK_ICONS[block.kind] : ICONS[part];
  const worst = checks.find((one) => one.part === part && one.level !== "good")?.level;
  return (
    <div className="row" data-off={on ? undefined : ""}>
      {handle}
      <button type="button" className="row-name" aria-current={open === part ? "true" : undefined} onClick={() => go(part)}>
        <Icon size={18} aria-hidden="true" />
        <span data-user-content={block?.title.trim() ? "" : undefined}>{name}</span>
        {worst ? (
          <span className={`flag flag-${worst}`}>
            <span className="unseen">{worst === "stop" ? t("Needs attention") : t("Worth a look")}</span>
          </span>
        ) : null}
      </button>
      {hasSwitch(part) ? (
        <button type="button" className="icon-button" aria-pressed={on} aria-label={t("Show {name}", { name })} title={on ? t("Take it off the page") : t("Put it on the page")} onClick={() => edit(switched(part, !on))}>
          {on ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}
        </button>
      ) : null}
    </div>
  );
}

/** How the page looks is below the edge of most windows. As long as it is, a strip under the list says so and leads there. */
function LookBelow({ rows }: { rows: RefObject<HTMLElement | null> }) {
  useLocale();
  const [below, setBelow] = useState(false);
  useEffect(() => {
    const element = rows.current;
    const list = element?.closest(".index-list");
    if (!element || !list) return;
    const watch = new IntersectionObserver((all) => {
      // While a page starts, several reports can arrive at once, and only the last one is true.
      const one = all[all.length - 1];
      setBelow(!one.isIntersecting && one.boundingClientRect.top > list.getBoundingClientRect().top);
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, [rows]);
  if (!below) return null;
  return (
    <button
      type="button"
      className="index-more"
      onClick={() => {
        rows.current?.scrollIntoView({ block: "end", behavior: calm() ? "auto" : "smooth" });
        rows.current?.querySelector("button")?.focus({ preventScroll: true });
      }}
    >
      <span>Look</span>
      {LOOK.map((id) => {
        const Icon = ICONS[id];
        return <Icon key={id} size={18} aria-hidden="true" />;
      })}
    </button>
  );
}

/** `short` leaves out how the page looks: on a phone that has a tab of its own. */
export function Contents({ short = false, onVersions }: { short?: boolean; onVersions?: () => void }) {
  useLocale();
  const { doc, config, edit, open, keep, part } = useDesk();
  const { parts, blocks } = config;
  const full = blocks.length >= LIMITS.blocks;
  const kind = PAGE_TYPES.find((one) => one.id === config.pageType);
  const looks = useRef<HTMLDivElement>(null);
  return (
    <>
      <nav className="index-list" aria-label={t("Contents of the page")}>
        <Pick<PageType>
          label="What is the page for?"
          value={config.pageType}
          options={PAGE_TYPES.map(({ id, label }) => ({ value: id, label }))}
          hint={kind ? t(kind.description) : undefined}
          onChange={(type) => {
            void keep("before", t(PAGE_TYPES.find((one) => one.id === type)?.label ?? ""));
            edit(() => applyPageType(doc, type));
          }}
        />
        <h2>On the page</h2>
        <Row part="brand" />
        <Sortable items={parts.map((id) => ({ id }))} nameOf={({ id }) => partName(config, id)} onOrder={(next) => edit((now) => ({ ...now, parts: next.map(({ id }) => id) }))}>
          {({ id }, handle) => <Row part={id} handle={handle} />}
        </Sortable>
        {blocks.length ? (
          <Sortable items={blocks} nameOf={({ id }) => partName(config, `block.${id}`)} onOrder={(next) => edit((now) => ({ ...now, blocks: next }))} className="index-blocks">
            {({ id }, handle) => <Row part={`block.${id}`} handle={handle} />}
          </Sortable>
        ) : null}
        <button type="button" className="row-add" aria-current={part === "add" ? "true" : undefined} disabled={full} onClick={() => open("add")}>
          <Plus size={18} aria-hidden="true" />
          <span>Add a section</span>
        </button>
        {full ? <p className="hint">{t("There is room for {count}.", { count: LIMITS.blocks })}</p> : null}
        <Row part="footer" />
        {short ? null : (
          <>
            <h2>Look</h2>
            <div ref={looks}>
              {LOOK.map((id) => (
                <Row key={id} part={id} />
              ))}
            </div>
          </>
        )}
        <h2>When it is out</h2>
        <Row part="search" />
        {onVersions ? (
          <div className="row">
            <button type="button" className="row-name" onClick={onVersions}>
              <History size={18} aria-hidden="true" />
              <span>Versions</span>
            </button>
          </div>
        ) : null}
      </nav>
      {short ? null : <LookBelow rows={looks} />}
    </>
  );
}
