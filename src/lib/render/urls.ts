// Addresses and files: what a page may link to, and what a file is called.
import type { Asset } from "../types";

/** Allows web addresses, mail, phone, places on the page and files next to it. Anything that could run code becomes "#". */
export function safeUrl(raw: string): string {
  // Tabs and line breaks are dropped as a browser drops them: "java<tab>script:" is still a script address.
  const url = (raw || "").replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|sms:)/i.test(url)) return url;
  // A bare email address is meant as an email link.
  if (/^[^\s@/:?#]+@[^\s@/:?#]+\.[^\s@/:?#]+$/.test(url)) return `mailto:${url}`;
  // example.com:8080/docs is a host with a port, not a scheme.
  if (/^[\w-]+(\.[\w-]+)+:\d+(\/|$|\?|#)/.test(url)) return `https://${url}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return "#";
  if (/^(#|\/|\.\/|\.\.\/|\?)/.test(url)) return url;
  // A bare file name (privacy.pdf, terms.php) is a file next to the page, not a domain.
  const file = /^[^/?#]+\.(html?|php|aspx?|jsp|pdf|txt|xml|json|csv|zip|png|jpe?g|gif|svg|webp|avif|ico|css|js|docx?|xlsx?|pptx?|mp[34]|webm)($|\?|#)/i;
  if (/^[\p{L}\p{N}_-]+(\.[\p{L}\p{N}_-]+)+(\/|$|\?|#)/u.test(url) && !file.test(url)) return `https://${url}`;
  return url;
}

/** A full web address. */
export function isValidEndpoint(url: string): boolean {
  try {
    return /^https?:$/.test(new URL(url.trim()).protocol);
  } catch {
    return false;
  }
}

const endings: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "font/woff2": "woff2",
  "font/woff": "woff",
  "font/ttf": "ttf",
  "font/otf": "otf",
  "application/font-woff": "woff",
  "application/font-woff2": "woff2",
  "application/x-font-ttf": "ttf",
  "application/x-font-otf": "otf",
};

export const extFor = (asset: Pick<Asset, "mime" | "name">): string => endings[asset.mime?.toLowerCase()] ?? /\.([a-z0-9]{2,5})$/i.exec(asset.name || "")?.[1].toLowerCase() ?? "bin";

/** A name for a file or a folder that every server takes. */
export const slug = (value: string, fallback: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "") || fallback;
