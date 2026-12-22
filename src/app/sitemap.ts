import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { path: "/", priority: 1 },
    { path: "/builder/", priority: 0.8 },
    { path: "/templates/", priority: 0.8 },
    { path: "/faq/", priority: 0.5 },
    { path: "/privacy/", priority: 0.3 },
  ].map(({ path, priority }) => ({ url: `${siteConfig.url}${path}`, lastModified, changeFrequency: "monthly", priority }));
}
