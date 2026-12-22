import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <p>
        <strong>Your pages stay on your device.</strong> <span>Free, without an account, and built entirely in your browser.</span>
      </p>
      <nav aria-label="Footer">
        <Link href="/privacy/">Privacy</Link>
        <Link href="/faq/">FAQ</Link>
        <a href={siteConfig.source}>Source on GitHub</a>
        <a href={siteConfig.loadout} translate="no">
          Loadout
        </a>
      </nav>
    </footer>
  );
}
