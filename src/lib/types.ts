export type PageType =
  | "coming-soon"
  | "maintenance"
  | "product-launch"
  | "under-construction"
  | "service-unavailable"
  | "domain-sale"
  | "waitlist";

/** An uploaded file, kept inline as a data URL so projects stay portable. */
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

export type LayoutKind = "centered" | "left" | "split" | "card";
export type SurfaceStyle = "glass" | "solid" | "outline" | "none";
export type CountdownStyle = "boxes" | "minimal" | "outline";
export type BackgroundKind = "solid" | "gradient" | "image";
export type AnimationKind =
  | "none"
  | "aurora"
  | "gradient"
  | "grid"
  | "stars"
  | "bubbles"
  | "waves";
export type ButtonStyle = "primary" | "secondary" | "ghost";
export type StatusLevel = "info" | "warning" | "progress" | "success";
export type HeadlineScale = "sm" | "md" | "lg" | "xl";
export type Placement = "header" | "content" | "footer";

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
  countdown: {
    enabled: boolean;
    /** Wall-clock date/time in `timezone`, format YYYY-MM-DDTHH:mm */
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
    /** ajax: submit with fetch and show inline result; native: classic form post (navigates to provider page). */
    submitMode: "ajax" | "native";
    emailField: string;
    includeName: boolean;
    nameField: string;
    placeholder: string;
    buttonLabel: string;
    successMessage: string;
    errorMessage: string;
    privacyNote: string;
    /** What the exported page shows if no endpoint is configured. */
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
  design: {
    layout: LayoutKind;
    background: {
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
    };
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
  };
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
    noindex: boolean;
    themeColor: string;
    customHead: string;
  };
}

export interface ProjectMeta {
  id: string;
  name: string;
  updatedAt: number;
  templateId: string;
}
