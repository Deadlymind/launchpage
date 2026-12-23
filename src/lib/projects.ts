// Where the pages live on this device: one draft for each page, a list of them,
// and the versions that were put aside. Drafts are written by the kit
// (useDraft); this file knows their names and everything around them.
import { asideOf, fromClassic, readKey, removeKeys, writeKeys } from "@/kit";
import { t } from "@/i18n";
import { uid } from "./ids";
import { normalizeConfig } from "./normalize";
import { type Doc, readOldSamples, withTexts } from "./samples";
import { zonedToEpoch } from "./timezone";
import type { Asset, PageConfig } from "./types";

/** What is stored of a page. */
export interface Saved extends Doc {
  /** The name of the project, or null while it goes by the name on the page. */
  name: string | null;
}

export interface PageMeta {
  id: string;
  name: string;
  at: number;
  /** Letters it takes up, which is near enough to bytes. */
  size: number;
  /** The page of the classic design it was taken from. As long as `at` is the same as above, nobody has changed it here. */
  classic?: { id: string; at: number };
}

const LIST = "launchpage.pages";
const LAST = "launchpage.last";
export const draftKey = (id: string): string => `launchpage.page.${id}`;
const versionsKey = (id: string): string => `launchpage.versions.${id}`;
export const newPageId = (): string => uid("page");

export const nameOf = (saved: Pick<Saved, "name" | "config">): string => saved.name?.trim() || saved.config.brand.name.trim() || t("Untitled project");

/** Two tabs may change the list at the same time. One after the other, then. */
const inTurn = <T>(work: () => Promise<T>): Promise<T> => (typeof navigator !== "undefined" && navigator.locks ? (navigator.locks.request("launchpage.pages", work) as Promise<T>) : work());

async function readList(): Promise<PageMeta[]> {
  const list = await readKey<PageMeta[]>(LIST);
  return Array.isArray(list) ? list : [];
}

export const listPages = async (): Promise<PageMeta[]> => (await readList()).sort((a, b) => b.at - a.at);

/** Notes in the list what a page is called now and when it was last changed. */
export function notePage(meta: PageMeta): Promise<void> {
  return inTurn(async () => {
    const list = await readList();
    await writeKeys([[LIST, [{ ...list.find((one) => one.id === meta.id), ...meta }, ...list.filter((one) => one.id !== meta.id)]]]);
  });
}

export const lastPage = (): string | null => {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
};
export const setLastPage = (id: string | null): void => {
  try {
    if (id) localStorage.setItem(LAST, id);
    else localStorage.removeItem(LAST);
  } catch {
    // Then the newest page opens next time.
  }
};

type Record_ = { version: number; at: number; value: Saved };

/** Whatever was stored, as this version of the app reads it. Null when it is no page. */
export function readSaved(value: unknown): Saved | null {
  const raw = value as Partial<Saved> | null | undefined;
  try {
    const config = normalizeConfig(raw?.config);
    const samples = Object.fromEntries(Object.entries(raw?.samples ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    return { name: typeof raw?.name === "string" ? raw.name : null, config, samples };
  } catch {
    return null;
  }
}

export async function readPage(id: string): Promise<Saved | null> {
  return readSaved((await readKey<Record_>(draftKey(id)))?.value);
}

/**
 * Reads a page to open it. When the browser was closed a moment after a change, the page was stored but the list
 * not: then the list learns now that there is this page, or what it is called.
 */
export async function openPage(id: string): Promise<Saved | null> {
  const record = await readKey<Record_>(draftKey(id));
  const saved = readSaved(record?.value);
  if (saved && (await readList()).find((one) => one.id === id)?.name !== nameOf(saved)) await notePage({ id, name: nameOf(saved), at: record?.at ?? Date.now(), size: sizeOf(saved) });
  return saved;
}

export const sizeOf = (value: unknown): number => JSON.stringify(value).length;

/** Stores a page that is not the open one: a copy, an import, a renamed one. */
export async function writePage(id: string, saved: Saved, at = Date.now()): Promise<void> {
  await writeKeys([[draftKey(id), { version: 1, at, value: saved }]]);
  await notePage({ id, name: nameOf(saved), at, size: sizeOf(saved) });
}

/** Removes a page and hands back a way to bring it back as it was. */
export async function removePage(id: string): Promise<() => Promise<void>> {
  const [draft, other, versions, list] = await Promise.all([readKey(draftKey(id)), readKey(asideOf(draftKey(id))), readKey(versionsKey(id)), readList()]);
  const meta = list.find((one) => one.id === id);
  await inTurn(async () => writeKeys([[LIST, (await readList()).filter((one) => one.id !== id)]]));
  await removeKeys([draftKey(id), asideOf(draftKey(id)), versionsKey(id)]);
  if (lastPage() === id) setLastPage(null);
  return async () => {
    const entries: [string, unknown][] = [
      [draftKey(id), draft],
      [asideOf(draftKey(id)), other],
      [versionsKey(id), versions],
    ];
    await writeKeys(entries.filter(([, value]) => value !== undefined));
    if (meta) await notePage(meta);
  };
}

// Versions

export type Why = "kept" | "download" | "before" | "opened";

export interface Version extends Doc {
  id: string;
  at: number;
  why: Why;
  /** What the person called it, or what was about to change it. */
  name: string;
}

interface Stored {
  /** Each picture and font once, however many versions use it. */
  files: Record<string, string>;
  versions: Version[];
}

const MOST = 40;
const placeholder = "stored:";

/** Every file in a page, handed to `change`, which says what becomes of its data. */
function eachFile(config: PageConfig, change: (dataUrl: string) => string): PageConfig {
  const one = <T extends Asset | null>(asset: T): T => (asset ? { ...asset, dataUrl: change(asset.dataUrl) } : asset);
  return {
    ...config,
    brand: { ...config.brand, logo: one(config.brand.logo) },
    design: { ...config.design, background: { ...config.design.background, image: one(config.design.background.image) }, customFonts: config.design.customFonts.map((font) => one(font)) },
    seo: { ...config.seo, favicon: one(config.seo.favicon), sharePicture: one(config.seo.sharePicture) },
    blocks: config.blocks.map((block) => ({ ...block, items: block.items.map((item) => ({ ...item, image: one(item.image) })) })),
  };
}

/** A short name for a file by its content. */
export function fingerprint(text: string): string {
  let one = 0xdeadbeef;
  let two = 0x41c6ce57;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    one = Math.imul(one ^ code, 2654435761);
    two = Math.imul(two ^ code, 1597334677);
  }
  return `${(one >>> 0).toString(36)}${(two >>> 0).toString(36)}${text.length.toString(36)}`;
}

export function packVersions(versions: readonly Version[]): Stored {
  const files: Record<string, string> = {};
  // Most versions hold the same pictures, and each of those is some million letters long: they are read once.
  const names = new Map<string, string>();
  const nameFor = (dataUrl: string): string => {
    const key = names.get(dataUrl) ?? fingerprint(dataUrl);
    names.set(dataUrl, key);
    files[key] = dataUrl;
    return placeholder + key;
  };
  return { versions: versions.map((version) => ({ ...version, config: eachFile(version.config, nameFor) })), files };
}

export function unpackVersions(stored: Stored | undefined): Version[] {
  if (!stored || !Array.isArray(stored.versions)) return [];
  return stored.versions.map((version) => ({ ...version, config: eachFile(version.config, (dataUrl) => (dataUrl.startsWith(placeholder) ? (stored.files?.[dataUrl.slice(placeholder.length)] ?? "") : dataUrl)) }));
}

/** When there are too many, the ones that nobody named go first, the oldest before the others. */
export function thinned(versions: readonly Version[], most = MOST): Version[] {
  const spare = versions.length - most;
  if (spare <= 0) return [...versions];
  const going = new Set(
    [...versions]
      .sort((a, b) => Number(a.why === "kept") - Number(b.why === "kept") || a.at - b.at)
      .slice(0, spare)
      .map((one) => one.id),
  );
  return versions.filter((one) => !going.has(one.id));
}

/** The versions of a page, newest first. */
export const readVersions = async (id: string): Promise<Version[]> => unpackVersions(await readKey<Stored>(versionsKey(id)));

const sameDoc = (a: Doc, b: Doc): boolean => a.config === b.config || JSON.stringify(a.config) === JSON.stringify(b.config);

/** Puts a version aside. One that looks like the newest is not stored twice, unless somebody gives it a name. */
export function addVersion(id: string, doc: Doc, why: Why, name = ""): Promise<Version[]> {
  return inTurn(async () => {
    const versions = await readVersions(id);
    if (why !== "kept" && versions[0] && sameDoc(versions[0], doc)) return versions;
    const next = thinned([{ id: uid("v"), at: Date.now(), why, name, config: doc.config, samples: doc.samples }, ...versions]);
    await writeKeys([[versionsKey(id), packVersions(next)]]);
    return next;
  });
}

/** Puts a version that was deleted back where it was. */
export function returnVersion(id: string, version: Version): Promise<Version[]> {
  return inTurn(async () => {
    const next = [version, ...(await readVersions(id)).filter((one) => one.id !== version.id)].sort((a, b) => b.at - a.at);
    await writeKeys([[versionsKey(id), packVersions(next)]]);
    return next;
  });
}

export function removeVersion(id: string, version: string): Promise<Version[]> {
  return inTurn(async () => {
    const next = (await readVersions(id)).filter((one) => one.id !== version);
    await writeKeys([[versionsKey(id), packVersions(next)]]);
    return next;
  });
}

// Pages of the classic design. It keeps them in localStorage, under names of its own.
// They belong to it: they are read here, and nothing in this file but `clearSavedWork`
// ever changes them.

const CLASSIC = "launchpage:";
const taken = "pages";

/** One page as the classic design holds it, or null when it cannot be read. */
export function readClassicPage(raw: string | null, samples: string | null, name: unknown): Saved | null {
  if (!raw) return null;
  try {
    const config = normalizeConfig(JSON.parse(raw));
    return { name: typeof name === "string" && name.trim() ? name : null, config, samples: readOldSamples(config, samples) };
  } catch {
    return null;
  }
}

interface ClassicPage {
  id: string;
  at: number;
  saved: Saved;
}

const classicKeys = (): string[] => {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(CLASSIC));
  } catch {
    return [];
  }
};

/** How many pages the classic design has stored, whether this one can read them or not. */
export const classicCount = (): number => classicKeys().filter((key) => key.startsWith(`${CLASSIC}project:`)).length;

function classicPages(): ClassicPage[] {
  const keys = classicKeys().filter((key) => key.startsWith(`${CLASSIC}project:`));
  if (!keys.length) return [];
  let index: { id?: unknown; name?: unknown; updatedAt?: unknown }[] = [];
  try {
    const list: unknown = JSON.parse(localStorage.getItem(`${CLASSIC}projects`) ?? "[]");
    if (Array.isArray(list)) index = list.filter((one) => typeof one === "object" && one !== null);
  } catch {
    // The pages themselves still count.
  }
  return keys.flatMap((key) => {
    const id = key.slice(`${CLASSIC}project:`.length);
    const known = index.find((one) => one.id === id);
    const saved = readClassicPage(localStorage.getItem(key), localStorage.getItem(`${CLASSIC}samples:${id}`), known?.name);
    return saved ? [{ id, at: Number(known?.updatedAt) || Date.now(), saved }] : [];
  });
}

/**
 * What makes a page another one. The classic design stores a page again on every visit, and its samples in the
 * language of the moment. So samples count by their English text, and entries without their ids.
 */
const textOf = ({ config, samples }: Saved, without: readonly string[]): string => JSON.stringify(withTexts(config, samples), (key, value: unknown) => (without.includes(key) ? undefined : value));
const contentOf = ({ id, saved }: ClassicPage): string => id + textOf(saved, ["id"]);

/**
 * On a first visit the classic builder stores the sample it opens with by itself, before anybody has done anything.
 * That is no page of the visitor's: same content, and a countdown that ends thirty days from then.
 */
const SAMPLE_THERE = "1to0k4d1v4sf3x27o";
const DAY = 86_400_000;
function isSample({ at, saved }: ClassicPage): boolean {
  const { target, timezone } = saved.config.countdown;
  const end = zonedToEpoch(target, timezone);
  return Math.abs(end - at - 30 * DAY) < DAY && fingerprint(textOf(saved, ["id", "target", "timezone"])) === SAMPLE_THERE;
}

/** The page that was open last in the classic design, by the name it has there. */
export const classicLast = (): string | null => {
  try {
    return localStorage.getItem(`${CLASSIC}last`);
  } catch {
    return null;
  }
};

/** A page that has come over. `twice`: it was changed here as well, so this device now has both versions. */
export interface News extends PageMeta {
  twice: boolean;
}

/**
 * Takes over what was made or changed in the classic design since the last look. A page that nobody has changed here
 * follows the one over there. One that was changed on both sides stays in both versions. Answers what is new.
 */
export function takeClassic(): Promise<News[]> {
  return inTurn(async () => {
    const seen = fromClassic(
      taken,
      classicPages().filter((one) => !isSample(one)),
      contentOf,
    );
    if (!seen.news.length) return [];
    /** Still what came over. The page itself says it: when the browser was closed at once, the list has not heard of the last change. */
    const untouched = async ({ id, name, at, classic }: PageMeta): Promise<boolean> => {
      if (classic?.at !== at) return false;
      const here = await readPage(id);
      return !here || (nameOf(here) === name && !fromClassic(taken, [{ id: classic.id, at, saved: here }], contentOf).news.length);
    };
    let list = await readList();
    const entries: [string, unknown][] = [];
    const fresh: News[] = [];
    for (const { id: from, at, saved } of seen.news) {
      let follows: PageMeta | undefined;
      for (const one of list) if (!follows && one.classic?.id === from && (await untouched(one))) follows = one;
      const id = follows?.id ?? (list.some((one) => one.id === from) ? newPageId() : from);
      const meta: PageMeta = { id, name: nameOf(saved), at, size: sizeOf(saved), classic: { id: from, at } };
      const others = list.filter((one) => one.id !== id);
      entries.push([draftKey(id), { version: 1, at, value: saved }]);
      list = [meta, ...others];
      fresh.push({ ...meta, twice: others.some((one) => one.classic?.id === from) });
    }
    await writeKeys([...entries, [LIST, list]]);
    seen.taken();
    return fresh.sort((a, b) => b.at - a.at);
  });
}

/** Removes everything this app has stored on the device, in both designs. */
export async function clearSavedWork(): Promise<void> {
  const last = lastPage();
  const ids = new Set([...(await readList()).map(({ id }) => id), ...(last ? [last] : [])]);
  await removeKeys([LIST, ...[...ids].flatMap((id) => [draftKey(id), asideOf(draftKey(id)), versionsKey(id)])]);
  for (const key of Object.keys(localStorage)) if (key.startsWith(CLASSIC) || key.startsWith("launchpage.")) localStorage.removeItem(key);
  fromClassic(taken, []).taken();
}
