import { seedPage } from "./sample-copy";
import type { PageConfig, PageType } from "./types";
import { epochToZonedLocal, localTimeZone } from "./timezone";

export function uid(prefix = "id"): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export interface PageTypeInfo {
  id: PageType;
  label: string;
  short: string;
  description: string;
}

export const PAGE_TYPES: PageTypeInfo[] = [
  { id: "coming-soon", label: "Coming soon", short: "Coming soon", description: "Tease a new website with a countdown and signup." },
  { id: "maintenance", label: "Under maintenance", short: "Maintenance", description: "Tell visitors you'll be back, with ETA and progress." },
  { id: "product-launch", label: "Product launch", short: "Launch", description: "Share key features and give visitors a clear next step before launch." },
  { id: "under-construction", label: "Website under construction", short: "Construction", description: "A friendly placeholder while the site is being built." },
  { id: "service-unavailable", label: "Service outage", short: "Unavailable", description: "Show visitors the service status and a button to try again." },
  { id: "domain-sale", label: "Domain for sale", short: "Domain sale", description: "Showcase a domain with price and offer button." },
  { id: "waitlist", label: "Product waitlist", short: "Waitlist", description: "Collect early-access signups via your form endpoint." },
];

/** Wall-clock target `hours` from now, in `tz`, rounded to the hour. */
export function futureTarget(hours: number, tz: string): string {
  const epoch = Date.now() + hours * 3600_000;
  const rounded = Math.ceil(epoch / 3600_000) * 3600_000;
  return epochToZonedLocal(rounded, tz);
}

type ContentPreset = {
  content: Partial<PageConfig["content"]>;
  countdown: Partial<PageConfig["countdown"]> & { hoursFromNow?: number };
  form: Partial<PageConfig["form"]>;
  contactShow: boolean;
  buttons: Array<Omit<PageConfig["buttons"][number], "id">>;
  noindex: boolean;
  seoTitleSuffix: string;
};

const PRESETS: Record<PageType, ContentPreset> = {
  "coming-soon": {
    content: {
      eyebrow: "Coming soon",
      headline: "Something great is on its way",
      description:
        "We're putting the finishing touches on our new website. Leave your email and we'll let you know the moment we launch.",
      showStatus: false,
      showProgress: false,
      showPrice: false,
      showHighlights: false,
    },
    countdown: { enabled: true, label: "Launching in", hoursFromNow: 24 * 30, expiredMessage: "We're live! Refresh the page to see what's new." },
    form: { enabled: true, buttonLabel: "Notify me", placeholder: "you@example.com", includeName: false, successMessage: "Thanks! We'll email you when we launch." },
    contactShow: false,
    buttons: [],
    noindex: false,
    seoTitleSuffix: "Coming soon",
  },
  maintenance: {
    content: {
      eyebrow: "Scheduled maintenance",
      headline: "We'll be back shortly",
      description:
        "We're performing scheduled maintenance to make things faster and more reliable. Thanks for your patience — we'll be back online soon.",
      showStatus: true,
      statusLevel: "progress",
      statusMessage: "Maintenance in progress. Your data is safe and no action is needed.",
      showProgress: true,
      progress: 65,
      progressLabel: "Upgrade progress",
      showPrice: false,
      showHighlights: false,
    },
    countdown: { enabled: true, label: "Estimated time remaining", hoursFromNow: 3, expiredMessage: "We should be back any moment now. Try refreshing the page." },
    form: { enabled: false },
    contactShow: true,
    buttons: [],
    noindex: true,
    seoTitleSuffix: "Under maintenance",
  },
  "product-launch": {
    content: {
      eyebrow: "Launching soon",
      headline: "Meet the product you've been waiting for",
      description:
        "A faster, simpler way to get your work done. Be the first to know when doors open and get launch-day perks.",
      showStatus: false,
      showProgress: false,
      showPrice: false,
      showHighlights: true,
    },
    countdown: { enabled: true, label: "Launch begins in", hoursFromNow: 24 * 14, expiredMessage: "It's launch day! The product is now available." },
    form: { enabled: true, buttonLabel: "Get early access", placeholder: "Your email address", includeName: false, successMessage: "You're on the list. Watch your inbox on launch day!" },
    contactShow: false,
    buttons: [{ label: "Watch the teaser", url: "#", style: "secondary", newTab: false }],
    noindex: false,
    seoTitleSuffix: "Launching soon",
  },
  "under-construction": {
    content: {
      eyebrow: "Under construction",
      headline: "Our new website is being built",
      description:
        "We're crafting a brand new experience. While we work behind the scenes, you can still reach us using the details below.",
      showStatus: true,
      statusLevel: "info",
      statusMessage: "Need something now? Our team is available by email and phone.",
      showProgress: true,
      progress: 40,
      progressLabel: "Build progress",
      showPrice: false,
      showHighlights: false,
    },
    countdown: { enabled: false, label: "Opening in", hoursFromNow: 24 * 21, expiredMessage: "We're open! Refresh to visit the new site." },
    form: { enabled: false },
    contactShow: true,
    buttons: [],
    noindex: false,
    seoTitleSuffix: "Under construction",
  },
  "service-unavailable": {
    content: {
      eyebrow: "Error 503",
      headline: "Service temporarily unavailable",
      description:
        "We're experiencing an unexpected issue and some services are unavailable. Our team has been notified and is working on a fix.",
      showStatus: true,
      statusLevel: "warning",
      statusMessage: "Please try again in a few minutes. Thanks for your patience.",
      showProgress: false,
      showPrice: false,
      showHighlights: false,
    },
    countdown: { enabled: false, label: "Next retry in", hoursFromNow: 1, expiredMessage: "Please refresh the page to try again." },
    form: { enabled: false },
    contactShow: true,
    buttons: [{ label: "Try again", url: "./", style: "primary", newTab: false }],
    noindex: true,
    seoTitleSuffix: "Temporarily unavailable",
  },
  "domain-sale": {
    content: {
      eyebrow: "Premium domain",
      headline: "This domain is for sale",
      description:
        "Own a short, memorable domain that's ready for your next brand, product or project. Serious inquiries only.",
      showStatus: false,
      showProgress: false,
      showPrice: true,
      price: "$4,900",
      priceNote: "Buy now or make an offer",
      showHighlights: true,
    },
    countdown: { enabled: false, label: "Offer ends in", hoursFromNow: 24 * 7, expiredMessage: "This offer has ended." },
    form: { enabled: false },
    contactShow: true,
    buttons: [{ label: "Make an offer", url: "mailto:hello@example.com?subject=Domain%20inquiry", style: "primary", newTab: false }],
    noindex: false,
    seoTitleSuffix: "Domain for sale",
  },
  waitlist: {
    content: {
      eyebrow: "Early access",
      headline: "Join the waitlist",
      description:
        "We're letting people in a few at a time. Reserve your spot and we'll send your invite as soon as it's ready.",
      showStatus: false,
      showProgress: false,
      showPrice: false,
      showHighlights: true,
    },
    countdown: { enabled: false, label: "Doors open in", hoursFromNow: 24 * 10, expiredMessage: "Invites are going out now!" },
    form: { enabled: true, buttonLabel: "Join the waitlist", placeholder: "you@company.com", includeName: true, successMessage: "You're on the waitlist! We'll be in touch soon." },
    contactShow: false,
    buttons: [],
    noindex: false,
    seoTitleSuffix: "Join the waitlist",
  },
};

const HIGHLIGHTS: Record<PageType, string[]> = {
  "coming-soon": ["Fresh new design", "Faster everything", "Launch-day surprises"],
  maintenance: ["Infrastructure upgrade", "Security improvements", "Performance tuning"],
  "product-launch": ["Set up in under two minutes", "Works with the tools you already use", "Early supporters get 3 months free"],
  "under-construction": ["New portfolio", "Online booking", "Customer portal"],
  "service-unavailable": ["Incident detected", "Engineers investigating", "Updates posted here"],
  "domain-sale": ["Secure transfer via escrow", "Short and brandable", "Registered for 10+ years"],
  waitlist: ["Priority onboarding", "Founding-member pricing", "Direct line to the team"],
};

/** Applies a page type's sample content to a config (keeps brand, design, contacts). */
export function applyPageType(config: PageConfig, type: PageType, replaceText = true): PageConfig {
  const p = PRESETS[type];
  const { hoursFromNow, ...countdown } = p.countdown;
  const next: PageConfig = structuredClone(config);
  next.pageType = type;
  if (replaceText) {
    next.content = {
      ...next.content,
      ...p.content,
      highlights: HIGHLIGHTS[type].map((text) => ({ id: uid("hl"), text })),
    };
    next.countdown = {
      ...next.countdown,
      ...countdown,
      target: futureTarget(hoursFromNow ?? 24 * 30, next.countdown.timezone),
    };
    next.form = { ...next.form, ...p.form };
    next.contact = { ...next.contact, show: p.contactShow };
    next.buttons = p.buttons.map((b) => ({ ...b, id: uid("btn") }));
    next.seo = {
      ...next.seo,
      noindex: p.noindex,
      title: `${next.brand.name || "My site"} — ${p.seoTitleSuffix}`,
      description: p.content.description ?? next.seo.description,
    };
    return seedPage(config, next, p);
  }
  return next;
}

export function baseConfig(): PageConfig {
  const tz = localTimeZone();
  return {
    version: 1,
    pageType: "coming-soon",
    templateId: "minimalist",
    brand: { name: "Lumen", showName: true, logo: null, logoHeight: 36 },
    content: {
      eyebrow: "",
      headline: "",
      description: "",
      showStatus: false,
      statusMessage: "",
      statusLevel: "info",
      showProgress: false,
      progress: 50,
      progressLabel: "Progress",
      showPrice: false,
      price: "",
      priceNote: "",
      showHighlights: false,
      highlights: [],
    },
    countdown: {
      enabled: true,
      target: futureTarget(24 * 30, tz),
      timezone: tz,
      label: "Launching in",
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
    contact: { show: false, email: "hello@example.com", phone: "", address: "" },
    socials: [
      { id: uid("so"), platform: "x", url: "https://x.com/" },
      { id: uid("so"), platform: "instagram", url: "https://instagram.com/" },
      { id: uid("so"), platform: "linkedin", url: "https://linkedin.com/" },
    ],
    socialPlacement: "content",
    buttons: [],
    design: {
      layout: "centered",
      background: {
        kind: "solid",
        color: "#ffffff",
        gradientFrom: "#6366f1",
        gradientVia: "#a855f7",
        useVia: false,
        gradientTo: "#ec4899",
        gradientAngle: 135,
        gradientRadial: false,
        image: null,
        overlayColor: "#000000",
        overlayOpacity: 40,
        blur: 0,
      },
      animation: "none",
      animColor1: "#6366f1",
      animColor2: "#ec4899",
      animOpacity: 50,
      animSpeed: 1,
      textColor: "#111111",
      mutedColor: "#6b7280",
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
    },
    footer: {
      enabled: true,
      text: "© {year} Lumen. All rights reserved.",
      links: [{ id: uid("fl"), label: "Privacy", url: "#" }],
      showCredit: false,
    },
    seo: {
      title: "Lumen — Coming soon",
      description: "",
      lang: "en",
      siteUrl: "",
      favicon: null,
      noindex: false,
      themeColor: "#111111",
      customHead: "",
    },
  };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, patch: unknown): T {
  if (!isObj(base) || !isObj(patch)) {
    // A null in an imported file ("countdown": null) keeps the default instead of breaking the page.
    if (patch === undefined || patch === null) return base;
    if (base === null) return patch as T;
    if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T;
    return (typeof patch === typeof base ? patch : base) as T;
  }
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    out[key] = deepMerge((base as Record<string, unknown>)[key], patch[key]);
  }
  return out as T;
}

/** Validates/repairs an untrusted config (e.g. from import or old localStorage). */
export function normalizeConfig(input: unknown): PageConfig {
  const base = baseConfig();
  if (!isObj(input)) throw new Error("Not a LaunchPage project file.");
  const merged = deepMerge(base, input);
  const types = PAGE_TYPES.map((p) => p.id);
  if (!types.includes(merged.pageType)) merged.pageType = "coming-soon";
  const ensureIds = <T extends { id: string }>(arr: T[], prefix: string) =>
    arr.filter(isObj).map((item) => ({ ...item, id: typeof item.id === "string" && item.id ? item.id : uid(prefix) }));
  merged.socials = ensureIds(merged.socials, "so");
  merged.buttons = ensureIds(merged.buttons, "btn");
  merged.footer.links = ensureIds(merged.footer.links, "fl");
  merged.content.highlights = ensureIds(merged.content.highlights, "hl");
  merged.design.customFonts = merged.design.customFonts.filter(
    (f) => isObj(f) && typeof f.dataUrl === "string" && typeof f.family === "string",
  );
  merged.content.progress = Math.max(0, Math.min(100, Number(merged.content.progress) || 0));
  return merged;
}
