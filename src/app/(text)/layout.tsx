import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, SkipLink } from "@/components/site/site-header";
import "@/styles/text.css";

/** Pages to read: the title on the wall, the text on a sheet pasted over its lower edge. */
export default function TextLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <div className="on-wall">
        <SiteHeader />
      </div>
      <main id="main" className="reading">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
