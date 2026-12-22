import Link from "next/link";
import { SiteHeader, SkipLink } from "@/components/site/site-header";
import "@/styles/text.css";

export const metadata = {
  title: { absolute: "Page not found · LaunchPage" },
  robots: { index: false },
};

/** A bare place on the wall, with what is left of the poster that hung there. */
export default function NotFound() {
  return (
    <>
      <SkipLink />
      <div className="lost on-wall">
        <SiteHeader />
        <main id="main">
          <div className="lost-words">
            <h1>Nothing is up here yet</h1>
            <p>This page could not be found. The link may be broken, or the page may have moved.</p>
            <div className="lost-buttons">
              <Link className="btn btn-main" href="/builder/">
                Open the builder
              </Link>
              <Link className="btn" href="/">
                Home
              </Link>
            </div>
          </div>
          <div className="lost-place" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </main>
      </div>
    </>
  );
}
