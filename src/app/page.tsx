import { Home } from "@/components/home/home";
import { SiteFooter } from "@/components/site/site-footer";
import { SkipLink } from "@/components/site/site-header";
import { pageFonts } from "@/lib/page-fonts";
import { siteConfig } from "@/lib/site";
import "@/styles/home.css";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: siteConfig.name,
  url: siteConfig.url,
  description: siteConfig.description,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SkipLink />
      <div data-typefaces={Object.keys(pageFonts).length}>
        <Home />
      </div>
      <SiteFooter />
    </>
  );
}
