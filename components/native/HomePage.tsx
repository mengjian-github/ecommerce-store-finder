import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { STORES } from "@/lib/store-directory";
import { Container, inline } from "@/components/Layout";
import { CtaRow, Sections, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";
import StoreDirectoryTool from "@/components/native/StoreDirectoryTool";

/**
 * Home: the finder itself is the first screen, on the deep green field, under
 * one compact headline. Everything the visitor reads sits below it, in the
 * approved section order, ending back at the directory.
 */
export default function HomePage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  // The tool wrapper owns id="tool"; keep the section's copy under a unique anchor.
  const sections = (content.sections as CopySection[]).map((section) =>
    section.id === "tool" ? { ...section, id: "tool-notes" } : section,
  );
  return (
    <PageShell tone="green">
      <section className="home-hero" aria-labelledby="home-title">
        <Container>
          <h1 id="home-title" className="home-title">
            {content.h1}
          </h1>
          <p className="home-lead">{inline(content.heroText)}</p>
          <div id="tool"><StoreDirectoryTool strings={t} /></div>
        </Container>
      </section>
      <div className="home-body">
        {content.hero ? (
          <Container>
            <figure className="home-hero-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={content.hero.src} alt={content.hero.alt} width={1200} height={675} loading="lazy" />
              {content.hero.caption ? <figcaption>{content.hero.caption}</figcaption> : null}
            </figure>
          </Container>
        ) : null}
        <Container>
          <section className="sample-value" id="verifiable-sample" aria-labelledby="verifiable-sample-title">
            <h2 id="verifiable-sample-title" className="copy-section-title">
              Verify the value yourself: all {STORES.length} sample rows and what the CSV gives you
            </h2>
            <div className="copy-section-body">
              <p>
                There is no paid tier to take on trust. Every row in the directory is published below straight from the same data the tool searches, with its category, platform signal, verification date and the live storefront source you can open to check it yourself. All of it is free, with no account and no export limit.
              </p>
            </div>
            <div className="ss-scroll">
              <table className="copy-table">
                <thead>
                  <tr>
                    <th scope="col">Store</th>
                    <th scope="col">Category</th>
                    <th scope="col">Platform signal</th>
                    <th scope="col">Checked</th>
                    <th scope="col">Source / verification basis</th>
                  </tr>
                </thead>
                <tbody>
                  {STORES.map((row) => (
                    <tr key={row.key}>
                      <td data-label="Store"><strong>{row.name}</strong></td>
                      <td data-label="Category">{row.category}</td>
                      <td data-label="Platform signal">{row.platform}</td>
                      <td data-label="Checked"><time dateTime={row.checked}>{row.checked}</time></td>
                      <td data-label="Source / verification basis">
                        <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">{row.source}</a> ({row.domain})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="sample-value-notes">
              <li><strong>What the free CSV contains:</strong> each exported row carries store name, domain, category, focus, platform signal, source URL and checked date — matching the rows you filtered or placed in Compare.</li>
              <li><strong>Check our work:</strong> open any source link above to verify the signal and date yourself. If a storefront has changed, tell us through the <a href="/contact/">contact page</a> and we will recheck and correct the row.</li>
            </ul>
          </section>
          <Sections sections={sections} t={t} toolHref="/#tool" />
          <div className="home-closing">
            <CtaRow ctas={content.ctas} />
          </div>
          {content.faq?.length ? (
            <section className="copy-faq" aria-labelledby="faq-title">
              <h2 id="faq-title">{t.faqHeading}</h2>
              {content.faq.map((entry) => (
                <details key={entry.question} className="copy-faq-item">
                  <summary>{entry.question}</summary>
                  <p>{inline(entry.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
        </Container>
      </div>
    </PageShell>
  );
}
