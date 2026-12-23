import JSZip from "jszip";
import { barePictures } from "./assets";
import type { PageConfig } from "./types";
import { renderSite } from "./render";
import { deploymentReadme, SITE_FOLDER } from "./deploy-readme";

export function fileBaseName(config: PageConfig): string {
  return (
    (config.brand.name || "launchpage")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "launchpage"
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function standaloneHtml(config: PageConfig): string {
  return renderSite(barePictures(config), { target: "inline" }).html;
}

export function downloadHtml(config: PageConfig) {
  const html = standaloneHtml(config);
  downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${fileBaseName(config)}.html`);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(0, comma);
  const payload = dataUrl.slice(comma + 1);
  if (/;base64/i.test(meta)) {
    const bin = atob(payload);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  return new TextEncoder().encode(decodeURIComponent(payload));
}

/**
 * What goes online has a folder of its own. The README and the project stay outside of it, because the project also
 * holds what is hidden on the page.
 */
export async function buildZip(config: PageConfig): Promise<Blob> {
  const site = renderSite(barePictures(config), { target: "zip" });
  const zip = new JSZip();
  zip.file(`${SITE_FOLDER}/index.html`, site.html);
  zip.file(`${SITE_FOLDER}/assets/css/styles.css`, site.css);
  zip.file(`${SITE_FOLDER}/assets/js/main.js`, site.js);
  for (const file of site.files) {
    if (file.dataUrl) zip.file(`${SITE_FOLDER}/${file.path}`, dataUrlToBytes(file.dataUrl));
    else if (file.text !== undefined) zip.file(`${SITE_FOLDER}/${file.path}`, file.text);
  }
  zip.file(
    `${SITE_FOLDER}/robots.txt`,
    config.seo.noindex ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n",
  );
  zip.file("README.md", deploymentReadme(config));
  zip.file("launchpage-project.json", JSON.stringify(projectFile(config), null, 2));
  return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

export async function downloadZip(config: PageConfig) {
  const blob = await buildZip(config);
  downloadBlob(blob, `${fileBaseName(config)}-site.zip`);
}

export function projectFile(config: PageConfig) {
  return { app: "LaunchPage", format: 1, exportedAt: new Date().toISOString(), config: barePictures(config) };
}

export function downloadProjectJson(config: PageConfig) {
  const json = JSON.stringify(projectFile(config), null, 2);
  downloadBlob(new Blob([json], { type: "application/json" }), `${fileBaseName(config)}.launchpage.json`);
}

/** Accepts either a full project file ({ app, config }) or a bare config object. */
export function extractConfig(parsed: unknown): unknown {
  if (parsed && typeof parsed === "object" && "config" in parsed) return (parsed as { config: unknown }).config;
  return parsed;
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
}
