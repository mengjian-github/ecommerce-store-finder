import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container, Faq, inline } from "@/components/Layout";
import { CtaRow, SectionBlock, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";

/**
 * The how-to-find guide: same shell, hero, type and section components as the
 * other guide pages, rendering content/how-to-find-shopify-stores.json.
 */
export default function HowToFindShopifyStoresPage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <PageShell tone="green">
      <section className="home-hero list-hero" aria-labelledby="howto-title">
        <Container>
          <h1 id="howto-title" className="home-title">
            {content.h1}
          </h1>
          <p className="home-lead">{inline(content.heroText)}</p>
        </Container>
      </section>
      <div className="home-body">
        <Container>
          <div className="copy-sections">
            {(content.sections as CopySection[]).map((section) => (
              <SectionBlock
                key={section.id}
                section={section}
                t={t}
                toolHref="/shopify-store-list/#finder"
                as={section.id === "closing" ? "div" : "section"}
              />
            ))}
          </div>
          <div className="home-closing">
            <CtaRow ctas={content.ctas} />
          </div>
          {content.faq?.length ? (
            <section className="copy-section" id="faq" aria-labelledby="faq-title">
              <h2 id="faq-title" className="copy-section-title">
                {t.faqHeading}
              </h2>
              <Faq items={content.faq} />
            </section>
          ) : null}
          <p className="doc-lead">
            Looking for named stores grouped by category positioning? See{" "}
            <a href="/ecommerce-store-examples/">14 real ecommerce store examples</a>. To read how each
            row is checked, see <a href="/about/">about Ecommerce Store Finder</a>. Browse the full{" "}
            <a href="/shopify-store-list/">shopify store list</a> to filter and compare stores yourself.
          </p>
        </Container>
      </div>
    </PageShell>
  );
}
