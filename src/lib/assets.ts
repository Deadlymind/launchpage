// Reads the files that people bring along: pictures, which are made smaller
// when they are larger than a page can show, and fonts.
import { t } from "@/i18n";
import { bareAddress } from "./bare";
import { uid } from "./ids";
import type { Asset, FontAsset, PageConfig } from "./types";

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(t("The file could not be read.")));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(t("This image could not be decoded.")));
    img.src = src;
  });
}

/** Every file in a page, handed to `change`, which says what becomes of its data. */
export function eachFile(config: PageConfig, change: (dataUrl: string) => string): PageConfig {
  const one = <T extends Asset | null>(asset: T): T => (asset ? { ...asset, dataUrl: change(asset.dataUrl) } : asset);
  return {
    ...config,
    brand: { ...config.brand, logo: one(config.brand.logo) },
    design: { ...config.design, background: { ...config.design.background, image: one(config.design.background.image) }, customFonts: config.design.customFonts.map((font) => one(font)) },
    seo: { ...config.seo, favicon: one(config.seo.favicon), sharePicture: one(config.seo.sharePicture) },
    blocks: config.blocks.map((block) => ({ ...block, items: block.items.map((item) => ({ ...item, image: one(item.image) })) })),
  };
}

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * Reads a picture. One that is larger than `maxSize` pixels is made smaller, so that the page stays light. SVG, GIF
 * and ICO files are kept as they are. The place and the names that a camera wrote into a photo never come along.
 */
export async function readImage(file: File, maxSize: number, quality = 0.86): Promise<Asset> {
  if (!file.type.startsWith("image/") && !/\.(ico|svg)$/i.test(file.name)) {
    throw new Error(t("Please choose an image file."));
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(t("Images must be 8 MB or smaller."));
  const original = bareAddress(await readAsDataUrl(file));
  const mime = file.type || (file.name.endsWith(".svg") ? "image/svg+xml" : "image/x-icon");
  const passthrough = /svg|gif|icon|ico/i.test(mime);
  if (passthrough) return { id: uid("img"), name: file.name, mime, dataUrl: original };

  const img = await loadImage(original);
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale >= 1 && file.size < 400 * 1024) {
    return { id: uid("img"), name: file.name, mime, dataUrl: original };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return { id: uid("img"), name: file.name, mime, dataUrl: original };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const keepAlpha = mime === "image/png" || mime === "image/webp";
  const outMime = keepAlpha ? "image/webp" : "image/jpeg";
  let dataUrl = canvas.toDataURL(outMime, quality);
  // Browsers without WebP encoding fall back to PNG silently.
  const actualMime = dataUrl.slice(5, dataUrl.indexOf(";"));
  if (dataUrl.length > original.length) dataUrl = original;
  const finalMime = dataUrl === original ? mime : actualMime;
  const ext = finalMime.split("/")[1]?.replace("jpeg", "jpg") ?? "img";
  const name = dataUrl === original ? file.name : file.name.replace(/\.[^.]+$/, "") + "." + ext;
  return { id: uid("img"), name, mime: finalMime, dataUrl };
}

const FONT_MIME: Record<string, string> = {
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
};

export async function readFont(file: File): Promise<FontAsset> {
  const ext = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "";
  if (!FONT_MIME[ext]) throw new Error(t("Upload a .woff2, .woff, .ttf or .otf font file."));
  if (file.size > 3 * 1024 * 1024) throw new Error(t("Font files must be 3 MB or smaller."));
  const raw = await readAsDataUrl(file);
  const dataUrl = `data:${FONT_MIME[ext]};base64,${raw.slice(raw.indexOf(",") + 1)}`;
  const family =
    file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[-_]+(regular|bold|medium|light|semibold|black|italic|variable|vf|webfont)\b/gi, "")
      .replace(/[-_]+/g, " ")
      .replace(/[^\p{L}\p{M}\p{N} ]/gu, "")
      .trim() || t("Custom Font");
  return { id: uid("font"), name: file.name, mime: FONT_MIME[ext], dataUrl, family };
}
