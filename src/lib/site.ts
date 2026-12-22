export const siteConfig = {
  name: "LaunchPage",
  tagline: "Free coming soon, maintenance and launch page builder",
  description:
    "Build a coming soon, maintenance, launch, waitlist or domain-for-sale page in your browser. Type the name, see it on eleven designs, and download a finished website with a countdown and a signup form. Free, no account, and your pages stay on your device.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  source: "https://github.com/Deadlymind/launchpage",
  loadout: "https://deadlymind.com/loadout",
  keywords: [
    "coming soon page",
    "maintenance page",
    "under construction page",
    "product launch page",
    "waitlist landing page",
    "domain for sale page",
    "countdown page builder",
    "free landing page builder",
    "static HTML export",
  ],
};

/** The pages of the header, in this order. The command palette offers them too. */
export const pages = [
  { href: "/builder/", title: "Builder" },
  { href: "/templates/", title: "Templates" },
  { href: "/faq/", title: "FAQ" },
];
