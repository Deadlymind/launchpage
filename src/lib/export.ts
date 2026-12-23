// Everything a page can be saved as.
import { eachFile } from "./assets";
import { bareAddress } from "./bare";
import { fontFiles } from "./font-files";
import { sitesOf } from "./headlines";
import { hostingReadme } from "./hosting";
import { fontNeeds, type RenderOptions, renderSite, type RenderResult } from "./render";
import { slug } from "./render/urls";
import { fontsReady, installCustomFonts, isDrawn, measureWith, shareAsset } from "./share";
import type { PageConfig } from "./types";

/** Pictures of pages from earlier versions may still say where and by whom they were taken. */
const clean = (config: PageConfig): PageConfig => eachFile(config, bareAddress);

export const fileBaseName = (config: PageConfig): string => slug(config.brand.name, "launchpage");

/** The finished page with its fonts. The letters are measured with them, so that the headline fits exactly. */
export async function finish(page: PageConfig, target: "inline" | "zip", preview?: RenderOptions["preview"]): Promise<RenderResult> {
  const config = clean(page);
  await installCustomFonts(config);
  await fontsReady(config, config.content.headline);
  const measure = measureWith(config);
  // Which letters occur is only known once the page is drawn.
  const text = renderSite(config, { target: "inline", measure }).html;
  const fonts = await fontFiles(fontNeeds(config), text);
  return renderSite(config, { target, measure, fonts, preview });
}

/** The page with a picture for sharing that shows it as it is now. */
export async function withFreshCard(config: PageConfig): Promise<PageConfig> {
  if (!isDrawn(config.seo.sharePicture)) return config;
  // A browser that cannot draw one keeps the one it has.
  const sharePicture = await shareAsset(config).catch(() => config.seo.sharePicture);
  return { ...config, seo: { ...config.seo, sharePicture } };
}

export const standaloneHtml = async (config: PageConfig): Promise<string> => (await finish(config, "inline")).html;

function bytesFrom(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const inside = dataUrl.slice(comma + 1);
  if (!/;base64/i.test(dataUrl.slice(0, comma))) return new TextEncoder().encode(decodeURIComponent(inside));
  const text = atob(inside);
  const bytes = new Uint8Array(text.length);
  for (let at = 0; at < text.length; at += 1) bytes[at] = text.charCodeAt(at);
  return bytes;
}

export const projectFile = (config: PageConfig) => ({ app: "LaunchPage", format: 1, exportedAt: new Date().toISOString(), config: clean(config) });
export const projectJson = (config: PageConfig): Blob => new Blob([JSON.stringify(projectFile(config), null, 2)], { type: "application/json" });

/**
 * The page and its files as an archive. What goes online has a folder of its own. The project stays outside of it,
 * because it also holds what is hidden on the page.
 */
export async function buildZip(config: PageConfig): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const { folder, page } of sitesOf(config)) {
    const site = await finish(await withFreshCard(page), "zip");
    zip.file(`${folder}/index.html`, site.html);
    zip.file(`${folder}/assets/css/styles.css`, site.css);
    if (site.js) zip.file(`${folder}/assets/js/main.js`, site.js);
    for (const file of site.files) zip.file(`${folder}/${file.path}`, file.dataUrl ? bytesFrom(file.dataUrl) : (file.text ?? ""));
    zip.file(`${folder}/robots.txt`, config.seo.noindex ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");
  }
  zip.file("README.md", hostingReadme(config));
  zip.file("launchpage-project.json", JSON.stringify(projectFile(config), null, 2));
  return zip.generateAsync({ type: "blob", mimeType: "application/zip", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

/** The page inside a project file, or the page itself. */
export function configIn(parsed: unknown): unknown {
  return typeof parsed === "object" && parsed !== null && "config" in parsed ? (parsed as { config: unknown }).config : parsed;
}
