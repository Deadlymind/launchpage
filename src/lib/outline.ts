// The parts of a page as the workspace lists them: what they are called, and
// whether they are on the page.
import { t } from "@/i18n";
import { blockName } from "./blocks";
import type { Change } from "./samples";
import type { PageConfig, PartId } from "./types";

export const PART_NAMES: Record<PartId, string> = {
  intro: "Headline and text",
  status: "Status message",
  price: "Price",
  countdown: "Countdown",
  progress: "Progress",
  form: "Signup form",
  highlights: "Highlights",
  buttons: "Buttons",
  contact: "Contact details",
  social: "Social media",
};
/** What is not a place on the page, or always there. */
export const OTHER_NAMES: Record<string, string> = {
  brand: "Name and logo",
  footer: "Footer",
  template: "Template",
  colours: "Colours",
  type: "Typefaces",
  background: "Background",
  layout: "Layout",
  search: "Search and sharing",
};

/** Whether a part can be seen on the page. */
export function isOn(config: PageConfig, part: string): boolean {
  const { content, countdown, form, contact, buttons, socials, footer, blocks, brand } = config;
  if (part.startsWith("block.")) return !blocks.find((one) => one.id === part.slice(6))?.hidden;
  switch (part) {
    case "brand":
      return (brand.showName && brand.name.trim() !== "") || brand.logo !== null;
    case "status":
      return content.showStatus;
    case "price":
      return content.showPrice;
    case "countdown":
      return countdown.enabled;
    case "progress":
      return content.showProgress;
    case "form":
      return form.enabled;
    case "highlights":
      return content.showHighlights;
    case "contact":
      return contact.show;
    case "buttons":
      return buttons.some((one) => one.label.trim());
    case "social":
      return socials.some((one) => one.url.trim());
    case "footer":
      return footer.enabled;
    default:
      return true;
  }
}

/** Parts without a switch of their own: they show as soon as there is something in them. */
export const hasSwitch = (part: string): boolean => part.startsWith("block.") || ["status", "price", "countdown", "progress", "form", "highlights", "contact", "footer"].includes(part);

/** Shows a part, or takes it off the page. Its texts stay. One without a text starts with an example. */
export function switched(part: string, on: boolean): Change {
  return (config) => {
    const { content } = config;
    const patch = <K extends keyof PageConfig>(key: K, values: Partial<PageConfig[K]>): PageConfig => ({ ...config, [key]: { ...(config[key] as object), ...values } });
    const example = (place: string, field: "statusMessage" | "price", values: Partial<PageConfig["content"]>, text: string) => {
      const empty = on && !content[field].trim();
      const next = patch("content", { ...values, ...(empty ? { [field]: t(text) } : {}) });
      return empty ? { config: next, samples: { [place]: text } } : next;
    };
    if (part.startsWith("block.")) return { ...config, blocks: config.blocks.map((one) => (one.id === part.slice(6) ? { ...one, hidden: !on } : one)) };
    switch (part) {
      case "status":
        return example("content.statusMessage", "statusMessage", { showStatus: on }, "Please try again in a few minutes. Thanks for your patience.");
      case "price":
        return example("content.price", "price", { showPrice: on }, "$4,900");
      case "progress":
        return patch("content", { showProgress: on });
      case "highlights":
        return patch("content", { showHighlights: on });
      case "countdown":
        return patch("countdown", { enabled: on });
      case "form":
        return patch("form", { enabled: on });
      case "contact":
        return patch("contact", { show: on });
      case "footer":
        return patch("footer", { enabled: on });
      default:
        return config;
    }
  };
}

export function partName(config: PageConfig, part: string): string {
  if (part.startsWith("block.")) {
    const block = config.blocks.find((one) => one.id === part.slice(6));
    return block ? blockName(block) : "";
  }
  return t(PART_NAMES[part as PartId] ?? OTHER_NAMES[part] ?? part);
}
