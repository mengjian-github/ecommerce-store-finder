import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "@/components/Layout";
import { CtaRow, Sections, paragraphs, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";

/**
 * About Ecommerce Store Finder: the same header, footer, palette and section
 * components as the rest of the site, rendering content/about.json verbatim.
 */
export default function AboutPage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <PageShell>
      <header className="doc-hero">
        <div className="container">
          <h1>{content.h1}</h1>
          <p className="doc-lead">{inline(content.heroText)}</p>
          <CtaRow ctas={content.ctas} />
        </div>
      </header>
      <div className="container doc-body">
        <Sections sections={content.sections as CopySection[]} t={t} toolHref="/" />
        {content.faq?.length ? (
          <div className="copy-sections">
            <section className="copy-section copy-faq" id="faq" aria-labelledby="faq-title">
              <h2 id="faq-title" className="copy-section-title">
                {t.faqHeading}
              </h2>
              {content.faq.map((item) => (
                <div className="copy-faq-item" key={item.question}>
                  <h3>{item.question}</h3>
                  {paragraphs(item.answer)}
                </div>
              ))}
            </section>
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}
