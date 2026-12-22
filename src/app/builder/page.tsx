import type { Metadata } from "next";
import { SiteHeader, SkipLink } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Page builder",
  description: "Build your coming soon, maintenance or launch page: texts, sections, countdown, signup form, colours and type, with a live preview and a download at the end.",
  alternates: { canonical: "/builder/" },
};

export default function BuilderPage() {
  return (
    <>
      <SkipLink />
      <div className="on-wall">
        <SiteHeader />
      </div>
      <main id="main">
        <h1>Page builder</h1>
      </main>
    </>
  );
}
