export const PAGE_TYPE_IDS = ["coming-soon", "maintenance", "product-launch", "under-construction", "service-unavailable", "domain-sale", "waitlist"] as const;
export type PageType = (typeof PAGE_TYPE_IDS)[number];

/** An uploaded file, kept inline as a data URL so that projects stay portable. */
export interface Asset {
  id: string;
  name: string;
  mime: string;
  dataUrl: string;
}

export interface FontAsset extends Asset {
  /** CSS font-family name used for the uploaded font. */
  family: string;
}

export const LAYOUTS = ["centered", "left", "split", "card", "poster", "halves"] as const;
export type LayoutKind = (typeof LAYOUTS)[number];
export const SURFACE_STYLES = ["glass", "solid", "outline", "none"] as const;
export type SurfaceStyle = (typeof SURFACE_STYLES)[number];
export const COUNTDOWN_STYLES = ["boxes", "minimal", "outline", "band", "flip", "line"] as const;
export type CountdownStyle = (typeof COUNTDOWN_STYLES)[number];
export const BACKGROUND_KINDS = ["solid", "gradient", "image"] as const;
export type BackgroundKind = (typeof BACKGROUND_KINDS)[number];
export const BACKDROPS = ["none", "aurora", "gradient", "grid", "stars", "bubbles", "waves", "rays", "stripes", "dots", "shapes", "sun"] as const;
export type AnimationKind = (typeof BACKDROPS)[number];
export const BUTTON_STYLES = ["primary", "secondary", "ghost"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];
export const STATUS_LEVELS = ["info", "warning", "progress", "success"] as const;
export type StatusLevel = (typeof STATUS_LEVELS)[number];
export const HEADLINE_SCALES = ["sm", "md", "lg", "xl", "fit"] as const;
export type HeadlineScale = (typeof HEADLINE_SCALES)[number];
export const PLACEMENTS = ["header", "content", "footer"] as const;
export type Placement = (typeof PLACEMENTS)[number];
export const LABEL_STYLES = ["plain", "tag", "pill"] as const;
export type LabelStyle = (typeof LABEL_STYLES)[number];
export const FRAMES = ["none", "line", "double", "hazard"] as const;
export type FrameKind = (typeof FRAMES)[number];
export const PROGRESS_STYLES = ["bar", "big"] as const;
export type ProgressStyle = (typeof PROGRESS_STYLES)[number];

export interface LinkButton {
  id: string;
  label: string;
  url: string;
  style: ButtonStyle;
  newTab: boolean;
}

export interface SocialLink {
  id: string;
  platform: string;
  url: string;
}

export interface FooterLink {
  id: string;
  label: string;
  url: string;
}

export interface Highlight {
  id: string;
  text: string;
}

/** The parts of the first screen, in the order they start in. */
export const PARTS = ["intro", "status", "price", "countdown", "progress", "form", "highlights", "buttons", "contact", "social"] as const;
export type PartId = (typeof PARTS)[number];

export const BLOCK_KINDS = ["features", "questions", "pictures", "team", "quote", "prices", "text"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];
export const TONES = ["page", "tint", "accent"] as const;
export type Tone = (typeof TONES)[number];

/** One entry of a block. Which fields count depends on the kind of the block: see blocks.ts. */
export interface BlockItem {
  id: string;
  /** Feature, question, person or plan. */
  title: string;
  /** What it does, the answer, the words said, what is included. */
  text: string;
  /** Role, caption, price note or the words on a button. */
  note: string;
  price: string;
  label: string;
  url: string;
  image: Asset | null;
  /** The plan that stands out. */
  strong: boolean;
}

/** A section below the first screen. */
export interface Block {
  id: string;
  kind: BlockKind;
  hidden: boolean;
  tone: Tone;
  title: string;
  text: string;
  items: BlockItem[];
}

export const HEADLINE_IDS = ["a", "b", "c"] as const;
export type HeadlineId = (typeof HEADLINE_IDS)[number];
/** A headline kept for comparison. The one that is shown stands in `content.headline` as well. */
export interface Headline {
  id: HeadlineId;
  text: string;
}

export interface Background {
  kind: BackgroundKind;
  color: string;
  gradientFrom: string;
  gradientVia: string;
  useVia: boolean;
  gradientTo: string;
  gradientAngle: number;
  gradientRadial: boolean;
  image: Asset | null;
  overlayColor: string;
  overlayOpacity: number;
  blur: number;
}

export interface Design {
  layout: LayoutKind;
  background: Background;
  animation: AnimationKind;
  animColor1: string;
  animColor2: string;
  animOpacity: number;
  animSpeed: number;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  accentTextColor: string;
  surfaceColor: string;
  surfaceOpacity: number;
  surfaceStyle: SurfaceStyle;
  radius: number;
  headingFont: string;
  bodyFont: string;
  customFonts: FontAsset[];
  headingWeight: number;
  headlineScale: HeadlineScale;
  headingUppercase: boolean;
  countdownStyle: CountdownStyle;
  labelStyle: LabelStyle;
  frame: FrameKind;
  progressStyle: ProgressStyle;
}

export interface PageConfig {
  version: 1;
  pageType: PageType;
  templateId: string;
  brand: {
    name: string;
    showName: boolean;
    logo: Asset | null;
    logoHeight: number;
  };
  content: {
    eyebrow: string;
    headline: string;
    description: string;
    showStatus: boolean;
    statusMessage: string;
    statusLevel: StatusLevel;
    showProgress: boolean;
    progress: number;
    progressLabel: string;
    showPrice: boolean;
    price: string;
    priceNote: string;
    showHighlights: boolean;
    highlights: Highlight[];
  };
  /** Headlines to compare: none, two or three. */
  headlines: Headline[];
  headline: HeadlineId;
  countdown: {
    enabled: boolean;
    /** Wall-clock date and time in `timezone`, format YYYY-MM-DDTHH:mm */
    target: string;
    timezone: string;
    label: string;
    showDate: boolean;
    showSeconds: boolean;
    units: { days: string; hours: string; minutes: string; seconds: string };
    onExpire: "message" | "hide" | "redirect";
    expiredMessage: string;
    redirectUrl: string;
  };
  form: {
    enabled: boolean;
    endpoint: string;
    encoding: "form" | "json";
    /** ajax: sent with fetch, the answer appears on the page. native: a classic form post, the provider's page opens. */
    submitMode: "ajax" | "native";
    emailField: string;
    includeName: boolean;
    nameField: string;
    placeholder: string;
    buttonLabel: string;
    successMessage: string;
    errorMessage: string;
    privacyNote: string;
    /** What the exported page shows while there is no address to send to. */
    fallback: "hide" | "mailto";
  };
  contact: {
    show: boolean;
    email: string;
    phone: string;
    address: string;
  };
  socials: SocialLink[];
  socialPlacement: Placement;
  buttons: LinkButton[];
  /** Order of the parts of the first screen. */
  parts: PartId[];
  blocks: Block[];
  design: Design;
  footer: {
    enabled: boolean;
    text: string;
    links: FooterLink[];
    showCredit: boolean;
  };
  seo: {
    title: string;
    description: string;
    lang: string;
    siteUrl: string;
    favicon: Asset | null;
    /** The picture other sites show with a link to the page. */
    sharePicture: Asset | null;
    noindex: boolean;
    themeColor: string;
    customHead: string;
  };
}
