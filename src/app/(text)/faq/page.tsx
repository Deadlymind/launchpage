import type { Metadata } from "next";
import Link from "next/link";
import { topics } from "@/lib/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about LaunchPage: hosting the downloaded page, signup forms, countdowns and time zones, fonts, comparing headlines, versions, and where your pages are stored.",
  alternates: { canonical: "/faq/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: topics.flatMap(({ entries }) => entries.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="reading-head on-wall">
        <h1>Frequently asked questions</h1>
      </div>
      <div className="reading-sheet faq">
        {topics.map(({ id, title, entries }) => (
          <section key={id} aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`}>{title}</h2>
            <div>
              {entries.map(({ q, a }) => (
                <details key={q} open={q === topics[0].entries[0].q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <p className="reading-end">
          <Link href="/builder/" className="btn btn-main">
            Open the builder
          </Link>
        </p>
      </div>
    </>
  );
}
