import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { STORE_RECORDS } from "@/lib/store-directory";
import { Container, inline } from "@/components/Layout";
import { Sections, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";
import StoreDirectoryTool from "@/components/native/StoreDirectoryTool";

/**
 * The full Shopify store list: the same working directory as the home page's,
 * with this page's own guide sections underneath and a close that returns to
 * the list.
 */
export default function ShopifyStoreListPage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <PageShell tone="green">
      <section className="home-hero list-hero" aria-labelledby="list-title">
        <Container>
          <h1 id="list-title" className="home-title">
            {content.h1}
          </h1>
          <p className="home-lead">{inline(content.heroText)}</p>
          <div id="finder"><StoreDirectoryTool strings={t} /></div>
        </Container>
      </section>
      <div className="home-body">
        <Container>
          <Sections sections={content.sections as CopySection[]} t={t} toolHref="/shopify-store-list/#finder" />
          <p className="doc-lead">
            Want to know who runs this directory and how each row is checked? Read{" "}
            <a href="/about/">about Ecommerce Store Finder</a>. Looking for named examples grouped by category
            positioning? See{" "}
            <a href="/ecommerce-store-examples/">14 real ecommerce store examples</a>. New to checking storefront
            signals? See <a href="/how-to-find-shopify-stores/">how to find Shopify stores</a>.
          </p>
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
