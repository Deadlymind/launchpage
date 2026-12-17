import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  CodeXmlIcon,
  FileArchiveIcon,
  FolderOpenIcon,
  ImageIcon,
  MailCheckIcon,
  MonitorSmartphoneIcon,
  MoonStarIcon,
  SearchCheckIcon,
  SparklesIcon,
  TypeIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/site/site-header";
import { HeroPreview, TemplateGallery } from "@/components/site/template-gallery";
import { PageTypeIcon } from "@/components/builder/page-type-icon";
import { PAGE_TYPES } from "@/lib/defaults";
import { TEMPLATES } from "@/lib/templates";
import { SITE } from "@/lib/site";

const FEATURES = [
  { icon: MonitorSmartphoneIcon, title: "Live, responsive preview", text: "See every change instantly on desktop, tablet and mobile — or go full screen." },
  { icon: CalendarClockIcon, title: "Countdowns with time zones", text: "Pick a launch time in any time zone. Exported timers keep ticking on any host." },
  { icon: MailCheckIcon, title: "Honest signup forms", text: "Connect Formspree, Getform, Basin or your own API. No endpoint, no fake “thanks”." },
  { icon: SparklesIcon, title: "Animated backgrounds", text: "Aurora, retro grid, starfield, waves and more — pure CSS, reduced-motion aware." },
  { icon: TypeIcon, title: "Fonts & brand colors", text: "27 curated Google Fonts, upload your own font files, accent and surface colors." },
  { icon: ImageIcon, title: "Your assets, bundled", text: "Logo, background image, favicon and fonts are packed into the ZIP automatically." },
  { icon: SearchCheckIcon, title: "SEO built in", text: "Title, description, canonical URL, Open Graph, noindex for maintenance windows." },
  { icon: FolderOpenIcon, title: "Projects saved locally", text: "Autosave to your browser, multiple projects, undo/redo, JSON import & export." },
  { icon: MoonStarIcon, title: "Light & dark editor", text: "A focused, professional workspace that follows your system theme." },
];

const FAQ = [
  {
    q: "Is LaunchPage really free?",
    a: "Yes. There is no account, no paid plan and no server: the editor runs entirely in your browser and your projects are stored in local storage.",
  },
  {
    q: "Do exported pages need LaunchPage to work?",
    a: "No. Exports are plain HTML, CSS and a tiny vanilla JavaScript file. Upload them to Netlify, Vercel, GitHub Pages, Cloudflare Pages, S3 or any shared hosting and they keep working forever.",
  },
  {
    q: "How do waitlist and email signup forms work?",
    a: "You paste the endpoint URL of a form service (Formspree, Getform, Basin, Web3Forms…) or your own API. Visitors' browsers submit directly to it. If no endpoint is configured, the exported page simply doesn't show a form — LaunchPage never pretends to collect emails.",
  },
  {
    q: "Will the countdown be correct for visitors in other time zones?",
    a: "Yes. You choose the launch time in a specific time zone, and the export stores it as an absolute UTC timestamp, so every visitor counts down to the same moment.",
  },
  {
    q: "Should my maintenance page return a 503 status?",
    a: "Ideally, yes — it tells search engines the downtime is temporary. Each ZIP includes a README with ready-to-use Nginx and Apache snippets, and you can enable noindex with one switch.",
  },
  {
    q: "Can I keep editing after exporting?",
    a: "Every ZIP contains a launchpage-project.json file. Import it in the editor at any time to continue where you left off, on any computer.",
  },
];

export default function Home() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE.name,
      applicationCategory: "DesignApplication",
      operatingSystem: "Web browser",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description: SITE.description,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500" /> Free · No signup · No backend
              </p>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Coming soon pages that look <span className="bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 bg-clip-text text-transparent">launch-ready</span>.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
                Design coming soon, maintenance, product launch, waitlist and domain-for-sale pages visually. Add a countdown, connect your form,
                then download a standalone site you can host anywhere.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/builder" className={buttonVariants({ size: "lg", className: "h-11 px-5 text-base" })}>
                  Start building <ArrowRightIcon />
                </Link>
                <Link href="/templates" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-5 text-base" })}>
                  Browse {TEMPLATES.length} templates
                </Link>
              </div>
              <ul className="mt-8 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {["Standalone HTML or ZIP export", "Countdown with time zones", "Desktop, tablet & mobile preview", "Projects saved in your browser"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckIcon className="size-4 text-primary" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* Page types */}
        <section className="border-y bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">One builder, every “not quite live” moment</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Seven page types with sensible defaults — switch any time, your design stays.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PAGE_TYPES.map((p) => {
                const t = TEMPLATES.find((x) => x.pageType === p.id) ?? TEMPLATES[0];
                return (
                  <Link
                    key={p.id}
                    href={`/builder?template=${t.id}`}
                    className="group rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <PageTypeIcon type={p.id} className="size-4.5" />
                    </span>
                    <h3 className="mt-3 font-semibold">{p.label}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      Create one <ArrowRightIcon className="size-3" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Polished templates, fully editable</h2>
              <p className="mt-2 max-w-2xl text-muted-foreground">Rendered live below — exactly what your exported page will look like.</p>
            </div>
            <Link href="/templates" className={buttonVariants({ variant: "outline" })}>
              See all templates <ArrowRightIcon />
            </Link>
          </div>
          <div className="mt-8">
            <TemplateGallery limit={6} />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-y bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">Everything a temporary page needs</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Professional results without a framework, a backend or a subscription.</p>
            <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title}>
                  <span className="flex size-10 items-center justify-center rounded-lg border bg-background shadow-xs">
                    <Icon className="size-5 text-primary" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Export */}
        <section id="export" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Export a real website, not a lock-in</h2>
            <p className="mt-3 text-muted-foreground">
              Download a single self-contained HTML file, a ZIP with separate HTML, CSS, JavaScript and assets, or copy the code. Upload it
              anywhere — it doesn&apos;t phone home and doesn&apos;t need the builder.
            </p>
            <ul className="mt-6 grid gap-3 text-sm">
              {[
                [FileArchiveIcon, "ZIP with your logo, background, favicon and fonts bundled"],
                [CodeXmlIcon, "Clean, readable HTML & CSS with a 3 KB vanilla JS runtime"],
                [CalendarClockIcon, "Countdown stored as UTC — accurate after deployment"],
                [MailCheckIcon, "Forms post straight to your endpoint, with real success/error states"],
              ].map(([Icon, text]) => {
                const I = Icon as typeof FileArchiveIcon;
                return (
                  <li key={text as string} className="flex items-start gap-3">
                    <I className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{text as string}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="overflow-hidden rounded-xl border bg-neutral-950 text-neutral-200 shadow-xl">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-neutral-400">
              <FileArchiveIcon className="size-3.5" /> orbit-site.zip
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
              {`index.html
assets/
  css/styles.css
  js/main.js
  images/logo.svg
  images/background.webp
  fonts/brand-display.woff2
favicon.png
robots.txt
README.md              ← deploy guide
launchpage-project.json ← re-import to edit`}
            </pre>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid gap-8 sm:grid-cols-3">
              {[
                ["1", "Pick a template", "Start from one of the designs or a page type."],
                ["2", "Make it yours", "Edit text, colors, fonts, countdown, form and links with a live preview."],
                ["3", "Export & deploy", "Download HTML or ZIP and drop it on any static host in minutes."],
              ].map(([n, title, text]) => (
                <div key={n} className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{n}</span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">Frequently asked questions</h2>
          <div className="mt-8 divide-y rounded-xl border">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 sm:px-6">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-violet-600 to-fuchsia-600 px-6 py-14 text-center text-white shadow-xl">
            <div className="bg-grid absolute inset-0 opacity-20" />
            <h2 className="relative text-3xl font-bold tracking-tight text-balance sm:text-4xl">Your launch page, live in ten minutes.</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-white/80">No account. No credit card. Just open the editor and start designing.</p>
            <Link
              href="/builder"
              className={buttonVariants({ size: "lg", variant: "secondary", className: "relative mt-7 h-11 bg-white px-6 text-base text-neutral-900 hover:bg-white/90" })}
            >
              Open the editor <ArrowRightIcon />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
