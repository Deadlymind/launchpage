import { uid } from "./ids";
import { type Doc, type Samples, textsOf } from "./samples";
import { epochToZonedLocal, localTimeZone } from "./timezone";
import { PARTS, type PageConfig, type PageType } from "./types";

export interface PageTypeInfo {
  id: PageType;
  label: string;
  description: string;
}

export const PAGE_TYPES: readonly PageTypeInfo[] = [
  { id: "coming-soon", label: "Coming soon", description: "Tease a new website with a countdown and signup." },
  { id: "maintenance", label: "Under maintenance", description: "Tell visitors you'll be back, with ETA and progress." },
  { id: "product-launch", label: "Product launch", description: "Share key features and give visitors a clear next step before launch." },
  { id: "under-construction", label: "Under construction", description: "A friendly placeholder while the site is being built." },
  { id: "service-unavailable", label: "Service outage", description: "Show visitors the service status and a button to try again." },
  { id: "domain-sale", label: "Domain for sale", description: "Showcase a domain with price and offer button." },
  { id: "waitlist", label: "Waitlist", description: "Collect early-access signups via your form endpoint." },
];

const hour = 3_600_000;

/** A moment `hours` from now, as a wall clock in `zone` shows it: the next full hour, and for a matter of days that day at `clock`. */
export function futureTarget(hours: number, zone: string, now = Date.now(), clock = "09:00"): string {
  if (hours < 48) return epochToZonedLocal(Math.ceil((now + hours * hour) / hour) * hour, zone);
  const today = Date.parse(`${epochToZonedLocal(now, zone).slice(0, 10)}T00:00Z`);
  return `${new Date(today + hours * hour).toISOString().slice(0, 10)}T${clock}`;
}

/** Sample texts and switches of one kind of page. `{name}` is the name of the page. */
interface Preset {
  texts: Readonly<Record<string, string>>;
  content: Partial<PageConfig["content"]>;
  countdown: { enabled: boolean; hours: number };
  form: Partial<PageConfig["form"]> & { enabled: boolean };
  highlights: readonly string[];
  contact: boolean;
  buttons: readonly Omit<PageConfig["buttons"][number], "id">[];
  noindex: boolean;
}

const nothing = { showStatus: false, showProgress: false, showPrice: false, showHighlights: false } as const;

export const PRESETS: Record<PageType, Preset> = {
  "coming-soon": {
    texts: {
      "content.eyebrow": "Coming soon",
      "content.headline": "{name} opens soon",
      "content.description": "The paint is still wet. Leave your email and we will write once, on the day the doors open.",
      "countdown.label": "Doors open in",
      "countdown.expiredMessage": "We're live! Refresh the page to see what's new.",
      "form.buttonLabel": "Notify me",
      "form.placeholder": "you@example.com",
      "form.successMessage": "Thanks! We'll email you when we launch.",
    },
    content: nothing,
    countdown: { enabled: true, hours: 24 * 30 },
    form: { enabled: true, includeName: false },
    highlights: ["Fresh new design", "Faster everything", "Launch-day surprises"],
    contact: false,
    buttons: [],
    noindex: false,
  },
  maintenance: {
    texts: {
      "content.eyebrow": "Scheduled maintenance",
      "content.headline": "{name} will be right back",
      "content.description": "We are changing a few engine parts while the ship is in harbour. Nothing is lost, and there is nothing you need to do.",
      "content.statusMessage": "Maintenance in progress. Your data is safe and no action is needed.",
      "content.progressLabel": "Upgrade progress",
      "countdown.label": "Estimated time remaining",
      "countdown.expiredMessage": "We should be back any moment now. Try refreshing the page.",
    },
    content: { ...nothing, showStatus: true, statusLevel: "progress", showProgress: true, progress: 65 },
    countdown: { enabled: true, hours: 3 },
    form: { enabled: false },
    highlights: ["Infrastructure upgrade", "Security improvements", "Performance tuning"],
    contact: true,
    buttons: [],
    noindex: true,
  },
  "product-launch": {
    texts: {
      "content.eyebrow": "Launching soon",
      "content.headline": "Say hello to {name}",
      "content.description": "It does one thing, and it is done before your coffee is. Be there when it leaves the house.",
      "countdown.label": "Launch begins in",
      "countdown.expiredMessage": "It's launch day! The product is now available.",
      "form.buttonLabel": "Get early access",
      "form.placeholder": "Your email address",
      "form.successMessage": "You're on the list. Watch your inbox on launch day!",
    },
    content: { ...nothing, showHighlights: true },
    countdown: { enabled: true, hours: 24 * 14 },
    form: { enabled: true, includeName: false },
    highlights: ["Set up in under two minutes", "Works with the tools you already use", "Early supporters get 3 months free"],
    contact: false,
    buttons: [],
    noindex: false,
  },
  "under-construction": {
    texts: {
      "content.eyebrow": "Under construction",
      "content.headline": "{name} is being built",
      "content.description": "The walls are up, the doors are still missing. Until the website opens you can reach us the old way.",
      "content.statusMessage": "Need something now? Our team is available by email and phone.",
      "content.progressLabel": "Build progress",
      "countdown.label": "Opening in",
      "countdown.expiredMessage": "We're open! Refresh to visit the new site.",
    },
    content: { ...nothing, showProgress: true, progress: 40, statusLevel: "info" },
    countdown: { enabled: true, hours: 24 * 21 },
    form: { enabled: false },
    highlights: ["New portfolio", "Online booking", "Customer portal"],
    contact: true,
    buttons: [],
    noindex: false,
  },
  "service-unavailable": {
    texts: {
      "content.eyebrow": "Error 503",
      "content.headline": "{name} is down for repairs",
      "content.description": "Something broke, and we know what. The engineers are on it, and this page changes as soon as they are done.",
      "content.statusMessage": "Please try again in a few minutes. Thanks for your patience.",
      "countdown.label": "Next retry in",
      "countdown.expiredMessage": "Please refresh the page to try again.",
    },
    content: { ...nothing, showStatus: true, statusLevel: "warning" },
    countdown: { enabled: false, hours: 1 },
    form: { enabled: false },
    highlights: ["Incident detected", "Engineers investigating", "Updates posted here"],
    contact: true,
    buttons: [{ label: "Try again", url: "./", style: "primary", newTab: false }],
    noindex: true,
  },
  "domain-sale": {
    texts: {
      "content.eyebrow": "Premium domain",
      "content.headline": "{name} is for sale",
      "content.description": "Short, easy to say on the phone, and it comes without a past. Serious enquiries get an answer the same day.",
      "content.price": "$4,900",
      "content.priceNote": "Buy now or make an offer",
      "countdown.label": "Offer ends in",
      "countdown.expiredMessage": "This offer has ended.",
    },
    content: { ...nothing, showPrice: true, showHighlights: true },
    countdown: { enabled: false, hours: 24 * 7 },
    form: { enabled: false },
    highlights: ["Secure transfer via escrow", "Short and brandable", "Registered for 10+ years"],
    contact: true,
    buttons: [{ label: "Make an offer", url: "Domain inquiry", style: "primary", newTab: false }],
    noindex: false,
  },
  waitlist: {
    texts: {
      "content.eyebrow": "Early access",
      "content.headline": "Get in line for {name}",
      "content.description": "We let people in a few at a time, so that every one of them gets an answer. Leave your email to keep your place.",
      "countdown.label": "Doors open in",
      "countdown.expiredMessage": "Invites are going out now!",
      "form.buttonLabel": "Join the waitlist",
      "form.placeholder": "you@example.com",
      "form.successMessage": "You're on the waitlist! We'll be in touch soon.",
    },
    content: { ...nothing, showHighlights: true },
    countdown: { enabled: false, hours: 24 * 10 },
    form: { enabled: true, includeName: false },
    highlights: ["Priority onboarding", "Founding-member pricing", "Direct line to the team"],
    contact: false,
    buttons: [],
    noindex: false,
  },
};

/** Texts every new page starts with, whatever kind it is. */
export const BASE_TEXTS: Samples = {
  "content.progressLabel": "Progress",
  "form.errorMessage": "Something went wrong. Please try again.",
  "form.privacyNote": "No spam. Unsubscribe at any time.",
  "form.buttonLabel": "Notify me",
  "form.placeholder": "you@example.com",
  "form.successMessage": "Thanks! You're on the list.",
  "units.days": "Days",
  "units.hours": "Hours",
  "units.minutes": "Minutes",
  "units.seconds": "Seconds",
  "footer.text": "All rights reserved.",
  "seo.lang": "en",
};

export function baseConfig(): PageConfig {
  const zone = localTimeZone();
  return {
    version: 1,
    pageType: "coming-soon",
    templateId: "minimalist",
    brand: { name: "", showName: true, logo: null, logoHeight: 36 },
    content: { eyebrow: "", headline: "", description: "", ...nothing, statusMessage: "", statusLevel: "info", progress: 50, progressLabel: "Progress", price: "", priceNote: "", highlights: [] },
    headlines: [],
    headline: "a",
    countdown: {
      enabled: true,
      target: futureTarget(24 * 30, zone),
      timezone: zone,
      label: "",
      showDate: true,
      showSeconds: true,
      units: { days: "Days", hours: "Hours", minutes: "Minutes", seconds: "Seconds" },
      onExpire: "message",
      expiredMessage: "We're live!",
      redirectUrl: "",
    },
    form: {
      enabled: true,
      endpoint: "",
      encoding: "form",
      submitMode: "ajax",
      emailField: "email",
      includeName: false,
      nameField: "name",
      placeholder: "you@example.com",
      buttonLabel: "Notify me",
      successMessage: "Thanks! You're on the list.",
      errorMessage: "Something went wrong. Please try again.",
      privacyNote: "No spam. Unsubscribe at any time.",
      fallback: "hide",
    },
    contact: { show: false, email: "", phone: "", address: "" },
    socials: [],
    socialPlacement: "content",
    buttons: [],
    parts: [...PARTS],
    blocks: [],
    design: {
      layout: "centered",
      background: { kind: "solid", color: "#ffffff", gradientFrom: "#6366f1", gradientVia: "#a855f7", useVia: false, gradientTo: "#ec4899", gradientAngle: 135, gradientRadial: false, image: null, overlayColor: "#000000", overlayOpacity: 40, blur: 0 },
      animation: "none",
      animColor1: "#6366f1",
      animColor2: "#ec4899",
      animOpacity: 50,
      animSpeed: 1,
      textColor: "#111111",
      mutedColor: "#5b616e",
      accentColor: "#111111",
      accentTextColor: "#ffffff",
      surfaceColor: "#111111",
      surfaceOpacity: 5,
      surfaceStyle: "outline",
      radius: 12,
      headingFont: "inter",
      bodyFont: "inter",
      customFonts: [],
      headingWeight: 700,
      headlineScale: "lg",
      headingUppercase: false,
      countdownStyle: "boxes",
      labelStyle: "plain",
      frame: "none",
      progressStyle: "bar",
    },
    footer: { enabled: true, text: "", links: [], showCredit: false },
    seo: { title: "", description: "", lang: "en", siteUrl: "", favicon: null, sharePicture: null, noindex: false, themeColor: "#111111", customHead: "" },
  };
}

/** An address that only stands for one. */
const example = "hello@example.com";

/**
 * Sets the page up as another kind: its parts and its sample texts.
 * What somebody wrote stays, unless `everything` is asked for.
 */
export function applyPageType(doc: Doc, type: PageType, options: { everything?: boolean; now?: number; copy?: Samples } = {}): Doc {
  const preset = PRESETS[type];
  const { config, samples } = doc;
  const everything = options.everything ?? false;
  const written = textsOf(config);
  const theirs = (place: string) => !everything && !samples[place] && !!written.get(place)?.trim();
  const texts: Record<string, string> = { ...preset.texts, ...options.copy };
  texts["seo.title"] = texts["content.headline"];
  texts["seo.description"] = texts["content.description"];
  for (const place of Object.keys(texts)) if (theirs(place)) delete texts[place];
  const ownHighlights = config.content.highlights.some((one) => !samples[`highlight.${one.id}`]);
  const ownButtons = config.buttons.some((one) => !samples[`button.${one.id}`]);
  const highlights = !everything && ownHighlights ? config.content.highlights : preset.highlights.map((text) => ({ id: uid("hl"), text }));
  const buttons = !everything && ownButtons ? config.buttons : preset.buttons.map((one) => ({ ...one, id: uid("btn") }));
  const { hours, enabled } = preset.countdown;
  const next: PageConfig = {
    ...config,
    pageType: type,
    content: { ...config.content, ...preset.content, highlights },
    countdown: { ...config.countdown, enabled, target: everything || !config.countdown.enabled || !enabled ? futureTarget(hours, config.countdown.timezone, options.now) : config.countdown.target },
    form: { ...config.form, ...preset.form },
    contact: { ...config.contact, show: preset.contact, email: preset.contact && !config.contact.email ? example : config.contact.email },
    buttons,
    headlines: everything ? [] : config.headlines,
    seo: { ...config.seo, noindex: preset.noindex },
  };
  if (highlights !== config.content.highlights) for (const one of highlights) texts[`highlight.${one.id}`] = one.text;
  if (buttons !== config.buttons) {
    for (const one of buttons) {
      texts[`button.${one.id}`] = one.label;
      if (one.url === "Domain inquiry") texts[`url.${one.id}`] = one.url;
    }
  }
  return { config: next, samples: texts };
}
