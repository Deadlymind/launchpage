// Headlines to compare: each of them gets a page of its own.
import { HEADLINE_IDS, type HeadlineId, type PageConfig } from "./types";

/** The page with another of its headlines. */
export function withHeadline(config: PageConfig, id: HeadlineId): PageConfig {
  const headline = config.headlines.find((one) => one.id === id);
  if (!headline) return config;
  // The title in the search results stays the same: only the page is compared.
  return { ...config, headline: id, content: { ...config.content, headline: headline.text } };
}

/** The headlines that are compared, without the ones nobody has written yet. */
export const headlinesOf = (config: PageConfig): HeadlineId[] => HEADLINE_IDS.filter((id) => config.headlines.some((one) => one.id === id && one.text.trim()));

/** The folders of a download that go online: the website, or one for each headline. */
export function sitesOf(config: PageConfig): { folder: string; page: PageConfig }[] {
  const ids = headlinesOf(config);
  return ids.length > 1 ? ids.map((id) => ({ folder: `version-${id}`, page: withHeadline(config, id) })) : [{ folder: "website", page: config }];
}
