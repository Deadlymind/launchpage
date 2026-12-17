import type { Metadata } from "next";
import { Builder } from "@/components/builder/builder";

export const metadata: Metadata = {
  title: "Editor",
  description: "Design your coming soon, maintenance or launch page with a live preview and export it as standalone HTML or ZIP.",
  alternates: { canonical: "/builder" },
};

export default function BuilderPage() {
  return <Builder />;
}
