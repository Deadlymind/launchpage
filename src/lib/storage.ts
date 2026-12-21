import { restoreSamples, sampleMetadata } from "./sample-copy";
import { t } from "@/i18n";
import type { PageConfig, ProjectMeta } from "./types";
import { normalizeConfig, uid } from "./defaults";

const INDEX_KEY = "launchpage:projects";
const PROJECT_KEY = (id: string) => `launchpage:project:${id}`;
const SAMPLES_KEY = (id: string) => `launchpage:samples:${id}`;
const LAST_KEY = "launchpage:last";

export class StorageFullError extends Error {
  constructor() {
    super("Browser storage is full. Remove large images or delete old projects, then try again.");
  }
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    if (err instanceof DOMException && (err.name === "QuotaExceededError" || err.code === 22)) {
      throw new StorageFullError();
    }
    throw err;
  }
}

export function listProjects(): ProjectMeta[] {
  try {
    const raw = safeGet(INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as ProjectMeta[]) : [];
    return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

function writeIndex(list: ProjectMeta[]) {
  safeSet(INDEX_KEY, JSON.stringify(list));
}

export function loadProject(id: string): PageConfig | null {
  const raw = safeGet(PROJECT_KEY(id));
  if (!raw) return null;
  try {
    return restoreSamples(normalizeConfig(JSON.parse(raw)), safeGet(SAMPLES_KEY(id)));
  } catch {
    return null;
  }
}

export function saveProject(id: string, name: string, config: PageConfig): ProjectMeta {
  safeSet(PROJECT_KEY(id), JSON.stringify(config));
  try {
    const metadata = sampleMetadata(config);
    if (metadata) localStorage.setItem(SAMPLES_KEY(id), metadata);
    else localStorage.removeItem(SAMPLES_KEY(id));
  } catch { /* The project itself is saved even when metadata does not fit. */ }
  const meta: ProjectMeta = { id, name: name || t("Untitled project"), updatedAt: Date.now(), templateId: config.templateId };
  const list = listProjects().filter((p) => p.id !== id);
  list.unshift(meta);
  writeIndex(list);
  safeSet(LAST_KEY, id);
  return meta;
}

export function createProjectId(): string {
  return uid("proj");
}

export function deleteProject(id: string) {
  try {
    localStorage.removeItem(PROJECT_KEY(id));
    localStorage.removeItem(SAMPLES_KEY(id));
  } catch {
    /* ignore */
  }
  writeIndex(listProjects().filter((p) => p.id !== id));
  if (safeGet(LAST_KEY) === id) {
    try {
      localStorage.removeItem(LAST_KEY);
    } catch {
      /* ignore */
    }
  }
}

export function renameProject(id: string, name: string) {
  writeIndex(listProjects().map((p) => (p.id === id ? { ...p, name } : p)));
}

export function lastProjectId(): string | null {
  return safeGet(LAST_KEY);
}

export function storageUsage(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("launchpage:")) total += (localStorage.getItem(key)?.length ?? 0) * 2;
    }
  } catch {
    /* ignore */
  }
  return total;
}
