// What the builder opens: a page that the address asks for, the one of last time, or a sample.
import { classicLast, lastPage, listPages, type News, newPageId, openPage, type PageMeta, type Saved, takeClassic } from "@/lib/projects";
import { type Start, takeStart } from "@/lib/start";
import { docFromTemplate, TEMPLATES } from "@/lib/templates";

export interface Opening {
  id: string;
  saved: Saved;
  /** Whether there is something of the visitor's in it. An untouched sample is not stored. */
  own: boolean;
  /** Whether it comes from the store of this device. */
  stored: boolean;
  /** The part that is open at first. */
  part: string;
}

export function sample(template: string = TEMPLATES[0].id, start: Start | null = null): Opening {
  const doc = docFromTemplate(template, start ? { name: start.name, target: start.target || undefined } : {});
  return { id: newPageId(), saved: { ...doc, name: null }, own: Boolean(start?.name.trim()), stored: false, part: "intro" };
}

/** A page that was made from scratch: with the templates open, to choose one. */
export const blank = (): Opening => ({ ...sample(), part: "template" });

export async function stored(id: string): Promise<Opening | null> {
  const saved = await openPage(id);
  return saved && { id, saved, own: true, stored: true, part: "intro" };
}

/** The page that was worked on last, in either design, except the ones in `without`. `news` has just been changed in the classic one. */
export async function latest(without: readonly string[] = [], news: readonly News[] = []): Promise<Opening | null> {
  const list = await listPages().catch((): PageMeta[] => []);
  const there = classicLast();
  const known = (pages: readonly PageMeta[]) => (there === null ? undefined : pages.find((one) => one.classic?.id === there)?.id);
  const ids = [known(news), lastPage(), known(list), ...list.map((one) => one.id)];
  for (const id of new Set(ids)) {
    const opening = id && !without.includes(id) ? await stored(id).catch(() => null) : null;
    if (opening) return opening;
  }
  return null;
}

/** The first page of a visit, and what has arrived from the classic design since the last one. */
export async function firstOpening(): Promise<{ opening: Opening; news: News[] }> {
  const news = await takeClassic().catch((): News[] => []);
  const asked = new URLSearchParams(location.search);
  const template = asked.get("template");
  if (template && TEMPLATES.some((one) => one.id === template)) return { opening: sample(template, takeStart()), news };
  if (asked.get("new") === "1") return { opening: blank(), news };
  return { opening: (await latest([], news)) ?? sample(), news };
}
