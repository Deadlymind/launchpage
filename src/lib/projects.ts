// Where the pages live on this device: one draft for each page, a list of them,
// and the versions that were put aside. Drafts are written by the kit
// (useDraft); this file knows their names and everything around them.
import { asideOf, readKey, removeKeys, writeKeys } from "@/kit";
import { t } from "@/i18n";
import { uid } from "./ids";
import { normalizeConfig } from "./normalize";
import { type Doc, readOldSamples, type Samples } from "./samples";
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
  return inTurn(async () => writeKeys([[LIST, [meta, ...(await readList()).filter((one) => one.id !== meta.id)]]]));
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
  return {
    versions: versions.map((version) => ({
      ...version,
      config: eachFile(version.config, (dataUrl) => {
        const key = fingerprint(dataUrl);
        files[key] = dataUrl;
        return placeholder + key;
      }),
    })),
    files,
  };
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

export function removeVersion(id: string, version: string): Promise<Version[]> {
  return inTurn(async () => {
    const next = (await readVersions(id)).filter((one) => one.id !== version);
    await writeKeys([[versionsKey(id), packVersions(next)]]);
    return next;
  });
}

// What earlier versions of the app stored

const OLD = "launchpage:";

/** One page as localStorage held it, or null when it cannot be read. */
export function readOldPage(raw: string | null, samples: string | null, name: unknown): Saved | null {
  if (!raw) return null;
  try {
    const config = normalizeConfig(JSON.parse(raw));
    return { name: typeof name === "string" && name.trim() ? name : null, config, samples: readOldSamples(config, samples) as Samples };
  } catch {
    return null;
  }
}

/**
 * Moves the pages of earlier versions from localStorage to where they live now.
 * An old entry goes only after its page has been read back from the new place.
 * Answers how many were moved.
 */
export async function moveOldPages(): Promise<number> {
  let keys: string[];
  try {
    keys = Object.keys(localStorage).filter((key) => key.startsWith(`${OLD}project:`));
  } catch {
    return 0;
  }
  if (!keys.length) return 0;
  let index: { id?: string; name?: string; updatedAt?: number }[] = [];
  try {
    const list: unknown = JSON.parse(localStorage.getItem(`${OLD}projects`) ?? "[]");
    if (Array.isArray(list)) index = list.filter((one) => typeof one === "object" && one !== null);
  } catch {
    // The pages themselves still count.
  }
  let moved = 0;
  for (const key of keys) {
    const id = key.slice(`${OLD}project:`.length);
    const known = index.find((one) => one.id === id);
    const saved = readOldPage(localStorage.getItem(key), localStorage.getItem(`${OLD}samples:${id}`), known?.name);
    // What cannot be read stays where it is.
    if (!saved) continue;
    if (!(await readPage(id))) await writePage(id, saved, Number(known?.updatedAt) || Date.now());
    if (!(await readPage(id))) continue;
    localStorage.removeItem(key);
    localStorage.removeItem(`${OLD}samples:${id}`);
    moved += 1;
  }
  const last = localStorage.getItem(`${OLD}last`);
  if (last && !lastPage()) setLastPage(last);
  if (!Object.keys(localStorage).some((key) => key.startsWith(`${OLD}project:`))) {
    localStorage.removeItem(`${OLD}projects`);
    localStorage.removeItem(`${OLD}last`);
  }
  return moved;
}

/** Removes everything this app has stored on the device. */
export async function clearSavedWork(): Promise<void> {
  const last = lastPage();
  const ids = new Set([...(await readList()).map(({ id }) => id), ...(last ? [last] : [])]);
  await removeKeys([LIST, ...[...ids].flatMap((id) => [draftKey(id), asideOf(draftKey(id)), versionsKey(id)])]);
  for (const key of Object.keys(localStorage)) if (key.startsWith(OLD) || key.startsWith("launchpage.")) localStorage.removeItem(key);
}
