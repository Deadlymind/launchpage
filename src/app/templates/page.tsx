import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, SkipLink } from "@/components/site/site-header";
import { TemplateWall } from "@/components/templates/template-wall";
import { pageFonts } from "@/lib/page-fonts";
import "@/styles/templates.css";

export const metadata: Metadata = {
  title: "Templates",
  description: "Eleven coming soon, maintenance, launch, waitlist, under construction, outage and domain-for-sale pages. Pick one and make it yours in the browser, free.",
  alternates: { canonical: "/templates/" },
};

export default function TemplatesPage() {
  return (
    <>
      <SkipLink />
      <div className="on-wall">
        <SiteHeader />
      </div>
      <main id="main" data-typefaces={Object.keys(pageFonts).length}>
        <div className="gallery-head on-wall">
          <h1>Eleven pages to start from</h1>
          <p>Each is a finished page with its own typeface, colours and countdown. Everything on it can be changed.</p>
        </div>
        <TemplateWall />
      </main>
      <SiteFooter />
    </>
  );
}
