import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "@/components/Layout";
import { CtaRow, Sections, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";

/**
 * A legal / document page: its headline band on the ivory surface, the approved
 * sections in their own order, the page's closing actions. The three policy
 * pages share this shell because the design draws them the same way; each
 * route keeps its own one-file component.
 */
export function DocPage({ content }: { content: PageContent }) {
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
          <section className="copy-faq" aria-labelledby="faq-title">
            <h2 id="faq-title">{t.faqHeading}</h2>
            {content.faq.map((entry) => (
              <details key={entry.question} className="copy-faq-item">
                <summary>{entry.question}</summary>
                <p>{entry.answer}</p>
              </details>
            ))}
          </section>
        ) : null}
      </div>
    </PageShell>
  );
}
