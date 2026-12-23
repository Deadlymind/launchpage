import type { Metadata } from "next";
import { Builder } from "@/components/builder/builder";
import { SiteHeader, SkipLink } from "@/components/site/site-header";
import "@/styles/builder.css";

export const metadata: Metadata = {
  title: "Page builder",
  description: "Build your coming soon, maintenance or launch page: texts, sections, countdown, signup form, colours and type, with a live preview and a download at the end.",
  alternates: { canonical: "/builder/" },
};

export default function BuilderPage() {
  return (
    <div className="builder">
      <SkipLink />
      <div className="on-wall">
        <SiteHeader />
      </div>
      <main id="main">
        <h1 className="unseen">Page builder</h1>
        <Builder />
      </main>
    </div>
  );
}
