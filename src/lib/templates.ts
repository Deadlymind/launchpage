// The eleven pages to start from. Each is a poster of its own: another ground,
// another typeface, another way to count down.
import { applyPageType, BASE_TEXTS, baseConfig } from "./defaults";
import { type Doc, localize, type Samples } from "./samples";
import type { Design, PageConfig, PageType } from "./types";

export interface Template {
  id: string;
  name: string;
  description: string;
  pageType: PageType;
  /** Name of the made-up thing the sample page is for. */
  brand: string;
  /** Sample texts that differ from those of the page type. */
  copy?: Samples;
  design: Omit<Partial<Design>, "background"> & { background: Partial<Design["background"]> };
  countdown?: Partial<PageConfig["countdown"]>;
}

const ink = (textColor: string, mutedColor: string, accentColor: string, accentTextColor: string) => ({ textColor, mutedColor, accentColor, accentTextColor, surfaceColor: textColor });
const solid = (color: string): Template["design"]["background"] => ({ kind: "solid", color });

export const TEMPLATES: readonly Template[] = [
  {
    id: "minimalist",
    name: "Minimalist",
    description: "One headline as large as the page, black on white, with a single red accent.",
    pageType: "coming-soon",
    brand: "Nightbus",
    design: {
      ...ink("#111111", "#4d4d4d", "#d6150a", "#ffffff"),
      layout: "poster",
      background: solid("#ffffff"),
      surfaceStyle: "none",
      radius: 0,
      headingFont: "inter",
      bodyFont: "inter",
      headingWeight: 800,
      headlineScale: "fit",
      countdownStyle: "line",
    },
  },
  {
    id: "dark-tech",
    name: "Dark Technology",
    description: "Lime on near-black, a slow scan across a field of dots and a countdown the size of a scoreboard.",
    pageType: "coming-soon",
    brand: "Owl Radar",
    copy: {
      "content.eyebrow": "Launching soon",
      "content.headline": "{name} goes live",
      "content.description": "Built at night, tested at breakfast. Leave your email and we will write the minute the switch is on.",
    },
    design: {
      ...ink("#eafbe6", "#b4c6b6", "#b6ff3b", "#0b1405"),
      layout: "left",
      background: solid("#07110c"),
      animation: "dots",
      animColor1: "#24382b",
      animColor2: "#2d4c18",
      animOpacity: 100,
      surfaceStyle: "none",
      radius: 0,
      headingFont: "space-grotesk",
      bodyFont: "space-grotesk",
      headingWeight: 700,
      headlineScale: "xl",
      countdownStyle: "band",
    },
  },
  {
    id: "corporate",
    name: "Corporate",
    description: "Half cobalt, half white: the name on one side, everything to do on the other.",
    pageType: "coming-soon",
    brand: "Pelican & Daughters",
    copy: {
      "content.eyebrow": "New website",
      "content.headline": "A new home for {name}",
      "content.description": "Same people, same telephone, far more daylight. The new website opens on the day shown here.",
    },
    design: {
      ...ink("#0a1640", "#46527a", "#0b3bdb", "#ffffff"),
      layout: "halves",
      background: solid("#ffffff"),
      surfaceStyle: "outline",
      surfaceOpacity: 0,
      radius: 2,
      headingFont: "ibm-plex-sans",
      bodyFont: "ibm-plex-sans",
      headingWeight: 700,
      headlineScale: "lg",
      countdownStyle: "boxes",
    },
  },
  {
    id: "gradient",
    name: "Gradient",
    description: "A coral sun coming up behind the headline, from peach at the horizon to lavender above.",
    pageType: "coming-soon",
    brand: "Marmalade",
    copy: {
      "content.headline": "Good morning, {name}",
      "content.description": "Something is getting up. Leave your email and we will wake you on the day, and only then.",
    },
    design: {
      ...ink("#2b1036", "#4a2a52", "#2b1036", "#ffe9dc"),
      layout: "centered",
      background: { kind: "gradient", gradientFrom: "#cdb9ff", gradientVia: "#ffc9c2", useVia: true, gradientTo: "#ffd9a0", gradientAngle: 180, gradientRadial: false },
      animation: "sun",
      animColor1: "#ff9a76",
      animColor2: "#ffc27a",
      animOpacity: 100,
      surfaceStyle: "none",
      radius: 28,
      headingFont: "outfit",
      bodyFont: "outfit",
      headingWeight: 700,
      headlineScale: "xl",
      countdownStyle: "minimal",
    },
  },
  {
    id: "luxury",
    name: "Luxury",
    description: "Champagne on bottle green inside a double frame, set in a fine old-style serif.",
    pageType: "coming-soon",
    brand: "Hotel Marzipan",
    copy: {
      "content.eyebrow": "By appointment",
      "content.headline": "{name} opens its doors",
      "content.description": "The silver is polished, and the bell at the desk still rings a little too loudly. We look forward to your visit.",
    },
    design: {
      ...ink("#f3e7c8", "#cbbf9c", "#e9d8ae", "#0e2a21"),
      layout: "centered",
      background: solid("#0e2a21"),
      frame: "double",
      surfaceStyle: "none",
      radius: 0,
      headingFont: "cormorant",
      bodyFont: "cormorant",
      headingWeight: 600,
      headlineScale: "xl",
      countdownStyle: "line",
    },
  },
  {
    id: "startup",
    name: "Startup",
    description: "Cut paper shapes in tomato, marigold and mint on lilac, with round buttons.",
    pageType: "waitlist",
    brand: "Moonsocks",
    countdown: { enabled: true },
    design: {
      ...ink("#1d1147", "#2c2158", "#ff6a4d", "#1d1147"),
      layout: "left",
      background: solid("#d9c7ff"),
      animation: "shapes",
      animColor1: "#ffb81c",
      animColor2: "#7fe0bc",
      animOpacity: 100,
      surfaceStyle: "none",
      radius: 30,
      headingFont: "plus-jakarta",
      bodyFont: "plus-jakarta",
      headingWeight: 800,
      headlineScale: "xl",
      countdownStyle: "boxes",
      labelStyle: "tag",
    },
  },
  {
    id: "maintenance",
    name: "Maintenance",
    description: "Calm petrol water and one large amber number that says how far along the work is.",
    pageType: "maintenance",
    brand: "Ferry 12",
    design: {
      ...ink("#fff6e3", "#b9d2d8", "#ffb627", "#1c1400"),
      layout: "left",
      background: solid("#0f3d4c"),
      animation: "waves",
      animColor1: "#0d3644",
      animColor2: "#0b2f3c",
      animOpacity: 100,
      surfaceStyle: "none",
      radius: 6,
      headingFont: "outfit",
      bodyFont: "outfit",
      headingWeight: 700,
      headlineScale: "lg",
      countdownStyle: "line",
      progressStyle: "big",
    },
  },
  {
    id: "product-launch",
    name: "Product Launch",
    description: "Hot pink rays that turn slowly behind wide letters and a flip clock.",
    pageType: "product-launch",
    brand: "Toaster 2",
    design: {
      ...ink("#25000c", "#4a0a1e", "#25000c", "#ffd3de"),
      layout: "centered",
      background: solid("#ff4d7a"),
      animation: "rays",
      animColor1: "#ff4d7a",
      animColor2: "#ff6a90",
      animOpacity: 100,
      surfaceStyle: "none",
      radius: 10,
      headingFont: "unbounded",
      bodyFont: "outfit",
      headingWeight: 800,
      headlineScale: "lg",
      countdownStyle: "flip",
    },
  },
  {
    id: "construction",
    name: "Construction",
    description: "Black capitals on safety yellow between two strips of hazard tape.",
    pageType: "under-construction",
    brand: "Bakery No. 4",
    design: {
      ...ink("#141200", "#3b3600", "#141200", "#ffd400"),
      layout: "poster",
      background: solid("#ffd400"),
      frame: "hazard",
      surfaceStyle: "none",
      radius: 0,
      headingFont: "bebas-neue",
      bodyFont: "archivo",
      headingWeight: 400,
      headlineScale: "fit",
      headingUppercase: true,
      countdownStyle: "band",
    },
  },
  {
    id: "domain",
    name: "Domain Sale",
    description: "The address and its price, both as large as they go, dark green on mint.",
    pageType: "domain-sale",
    brand: "tuesday.example",
    design: {
      ...ink("#06382a", "#2c5a4b", "#06382a", "#bff3d8"),
      layout: "poster",
      background: solid("#bff3d8"),
      surfaceStyle: "none",
      radius: 14,
      headingFont: "sora",
      bodyFont: "sora",
      headingWeight: 800,
      headlineScale: "fit",
      countdownStyle: "boxes",
      labelStyle: "tag",
    },
  },
  {
    id: "status",
    name: "Status Terminal",
    description: "A plain incident notice in typewriter letters, with a red label and a button to try again.",
    pageType: "service-unavailable",
    brand: "Pigeon Post",
    design: {
      ...ink("#161616", "#4c4b47", "#c81e0c", "#ffffff"),
      layout: "left",
      background: solid("#f0efea"),
      surfaceStyle: "none",
      radius: 0,
      headingFont: "jetbrains-mono",
      bodyFont: "jetbrains-mono",
      headingWeight: 800,
      headlineScale: "lg",
      countdownStyle: "band",
      labelStyle: "tag",
      frame: "line",
    },
  },
];

export const getTemplate = (id: string): Template => TEMPLATES.find((one) => one.id === id) ?? TEMPLATES[0];

/** The look of a template on another page. Uploaded photos and fonts stay, so that nothing somebody brought along gets lost. */
export function applyTemplateDesign(config: PageConfig, template: Template): PageConfig {
  const { design: start } = baseConfig();
  const photo = config.design.background.image;
  const keepPhoto = config.design.background.kind === "image" && photo !== null;
  return {
    ...config,
    templateId: template.id,
    design: {
      ...start,
      ...template.design,
      customFonts: config.design.customFonts,
      background: { ...start.background, ...template.design.background, image: photo, ...(keepPhoto ? { kind: "image" as const } : {}) },
    },
    seo: { ...config.seo, themeColor: template.design.background.color ?? template.design.background.gradientFrom ?? template.design.accentColor ?? config.seo.themeColor },
  };
}

/** A new page made from a template, with its sample content. `name` replaces the made-up one. */
export function docFromTemplate(id: string, options: { name?: string; now?: number; target?: string } = {}): Doc {
  const template = getTemplate(id);
  const start = baseConfig();
  const name = options.name?.trim() || template.brand;
  const doc = applyPageType({ config: { ...start, brand: { ...start.brand, name } }, samples: BASE_TEXTS }, template.pageType, { everything: true, now: options.now, copy: template.copy });
  const config = applyTemplateDesign(doc.config, template);
  const countdown = { ...config.countdown, ...template.countdown, ...(options.target ? { target: options.target } : {}) };
  return localize({ config: { ...config, countdown }, samples: { ...BASE_TEXTS, ...doc.samples, ...(options.name?.trim() ? {} : { "brand.name": template.brand }) } });
}

/**
 * This page in the design of a template. With `everything` it gets the template's sample texts as well. What somebody
 * brought along, linked to or set up stays in both cases.
 */
export function dressedAs(doc: Doc, template: Template, everything: boolean): Doc {
  if (!everything) return { ...doc, config: applyTemplateDesign(doc.config, template) };
  const own = doc.config;
  const { config, samples } = docFromTemplate(template.id, { name: doc.samples["brand.name"] ? "" : own.brand.name });
  const { endpoint, encoding, submitMode, emailField, nameField, includeName, fallback } = own.form;
  const { target, timezone, onExpire, redirectUrl } = own.countdown;
  const linked = own.buttons.some((one) => one.url.trim() && !doc.samples[`url.${one.id}`]);
  return {
    samples,
    config: {
      ...config,
      brand: { ...own.brand, name: config.brand.name },
      form: { ...config.form, endpoint, encoding, submitMode, emailField, nameField, includeName, fallback },
      countdown: { ...config.countdown, target, timezone, onExpire, redirectUrl },
      contact: own.contact.email.trim() || own.contact.phone.trim() || own.contact.address.trim() ? own.contact : config.contact,
      buttons: linked ? own.buttons : config.buttons,
      footer: { ...config.footer, links: own.footer.links },
      socials: own.socials,
      socialPlacement: own.socialPlacement,
      blocks: own.blocks,
      seo: { ...own.seo, title: config.seo.title, description: config.seo.description, noindex: config.seo.noindex, themeColor: config.seo.themeColor },
      design: { ...config.design, customFonts: own.design.customFonts, background: { ...config.design.background, image: own.design.background.image } },
    },
  };
}
