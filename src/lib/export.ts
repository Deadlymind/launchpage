// Everything a page can be saved as.
import { fontFiles } from "./font-files";
import { hostingReadme } from "./hosting";
import { fontNeeds, type RenderOptions, renderSite, type RenderResult } from "./render";
import { slug } from "./render/urls";
import { fontsReady, installCustomFonts, isDrawn, measureWith, shareAsset } from "./share";
import { HEADLINE_IDS, type HeadlineId, type PageConfig } from "./types";

export const fileBaseName = (config: PageConfig): string => slug(config.brand.name, "launchpage");

/** The page with another of its headlines. */
export function withHeadline(config: PageConfig, id: HeadlineId): PageConfig {
  const headline = config.headlines.find((one) => one.id === id);
  if (!headline) return config;
  // The title in the search results stays the same: only the page is compared.
  return { ...config, headline: id, content: { ...config.content, headline: headline.text } };
}

/** The headlines that are compared, without the ones nobody has written yet. */
export const headlinesOf = (config: PageConfig): HeadlineId[] => HEADLINE_IDS.filter((id) => config.headlines.some((one) => one.id === id && one.text.trim()));

/** The finished page with its fonts. The letters are measured with them, so that the headline fits exactly. */
export async function finish(config: PageConfig, target: "inline" | "zip", preview?: RenderOptions["preview"]): Promise<RenderResult> {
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

export const projectFile = (config: PageConfig) => ({ app: "LaunchPage", format: 1, exportedAt: new Date().toISOString(), config });
export const projectJson = (config: PageConfig): Blob => new Blob([JSON.stringify(projectFile(config), null, 2)], { type: "application/json" });

/** The page and its files as an archive. With headlines to compare, each has a folder of its own. */
export async function buildZip(config: PageConfig): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const versions = headlinesOf(config);
  const folders: { folder: string; page: PageConfig }[] = versions.length > 1 ? versions.map((id) => ({ folder: `version-${id}/`, page: withHeadline(config, id) })) : [{ folder: "", page: config }];
  for (const { folder, page } of folders) {
    const site = await finish(await withFreshCard(page), "zip");
    zip.file(`${folder}index.html`, site.html);
    zip.file(`${folder}assets/css/styles.css`, site.css);
    if (site.js) zip.file(`${folder}assets/js/main.js`, site.js);
    for (const file of site.files) zip.file(folder + file.path, file.dataUrl ? bytesFrom(file.dataUrl) : (file.text ?? ""));
    zip.file(`${folder}robots.txt`, config.seo.noindex ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");
  }
  zip.file("README.md", hostingReadme(config));
  zip.file("launchpage-project.json", JSON.stringify(projectFile(config), null, 2));
  return zip.generateAsync({ type: "blob", mimeType: "application/zip", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

/** The page inside a project file, or the page itself. */
export function configIn(parsed: unknown): unknown {
  return typeof parsed === "object" && parsed !== null && "config" in parsed ? (parsed as { config: unknown }).config : parsed;
}
