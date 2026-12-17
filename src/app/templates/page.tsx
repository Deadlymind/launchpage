import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site/site-header";
import { TemplateGallery } from "@/components/site/template-gallery";
import { TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Free coming soon, maintenance, product launch, waitlist, under construction and domain-for-sale page templates. Customize them live and export standalone HTML.",
  alternates: { canonical: "/templates" },
};

export default function TemplatesPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">Templates</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          {TEMPLATES.length} polished starting points. Click one to open it in the editor — everything stays editable, and you can switch
          designs later without losing your content.
        </p>
        <div className="mt-10">
          <TemplateGallery />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
