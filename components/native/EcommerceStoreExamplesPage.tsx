import type { ReactNode } from "react";
import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container, inline } from "@/components/Layout";
import { CtaRow, SectionBlock, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";

const URL_RE = /https?:\/\/[^\s|]+/g;

/** Turns the bare source URLs in a store row into working links; the row's words stay verbatim. */
function linkified(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_RE)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    nodes.push(
      <a key={index} href={match[0]} target="_blank" rel="noopener noreferrer">
        {match[0]}
      </a>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/**
 * The at-a-glance section stores its rows one per line, copied as stored. Render
 * the intro paragraph, then each line as its own row so the 14 stores read as a
 * list instead of one run-on paragraph.
 */
function StoreExamplesAtAGlance({ section }: { section: CopySection }) {
  const blocks = (section.body ?? "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  const intro = blocks[0] ?? "";
  const rows = blocks
    .slice(1)
    .join("\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <section className="copy-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      {section.title ? (
        <h2 id={`${section.id}-title`} className="copy-section-title">
          {section.title}
        </h2>
      ) : null}
      {intro ? (
        <div className="copy-section-body">
          <p>{inline(intro)}</p>
        </div>
      ) : null}
      {rows.length ? (
        <ul className="copy-items">
          {rows.map((row, index) => (
            <li key={index} className="copy-item">
              <p>{linkified(row)}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/**
 * The ecommerce store examples guide: the same header, footer, type, palette
 * and section components as /shopify-store-list/, rendering the approved words
 * in content/ecommerce-store-examples.json.
 */
export default function EcommerceStoreExamplesPage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <PageShell tone="green">
      <section className="home-hero list-hero" aria-labelledby="examples-title">
        <Container>
          <h1 id="examples-title" className="home-title">
            {content.h1}
          </h1>
          <p className="home-lead">{inline(content.heroText)}</p>
        </Container>
      </section>
      <div className="home-body">
        <Container>
          <div className="copy-sections">
            {(content.sections as CopySection[]).map((section) =>
              section.id === "at-a-glance" ? (
                <StoreExamplesAtAGlance key={section.id} section={section} />
              ) : (
                <SectionBlock
                  key={section.id}
                  section={section}
                  t={t}
                  toolHref="/shopify-store-list/#finder"
                  as={section.id === "closing" ? "div" : "section"}
                />
              ),
            )}
          </div>
          <div className="home-closing">
            <CtaRow ctas={content.ctas} />
          </div>
          <p className="doc-lead">
            These rows come from the live directory.{" "}
            <a href="/shopify-store-list/">Search the Shopify store list</a> to filter, shortlist and compare the
            stores yourself. Want to check the platform signals behind each row? Read{" "}
            <a href="/how-to-find-shopify-stores/">how to find Shopify stores</a>.
          </p>
        </Container>
      </div>
    </PageShell>
  );
}
