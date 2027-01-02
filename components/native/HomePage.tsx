import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { STORE_RECORDS } from "@/lib/store-directory";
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
  const sections = (content.sections as CopySection[]).filter((section) => section.id !== "tool");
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
          <Sections sections={sections} t={t} toolHref="/#tool" />
          <div className="home-closing">
            <CtaRow ctas={content.ctas} />
            <p className="doc-lead">
              This finder is the compact version; the full <a href="/shopify-store-list/">shopify store list</a> carries every checked row with its source and date.
            </p>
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
