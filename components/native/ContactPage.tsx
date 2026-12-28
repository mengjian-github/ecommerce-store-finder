import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container, inline } from "@/components/Layout";
import { Sections, type CopySection } from "@/components/site/ContentSections";
import { PageShell } from "@/components/site/PageShell";
import { ContactForm } from "@/components/site/ContactForm";

/**
 * Contact: the way to reach us sits where the eye lands — the form first,
 * under one headline — then the approved sections that say what each message
 * kind is for.
 */
export default function ContactPage({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <PageShell>
      <header className="contact-hero">
        <Container>
          <h1>{content.h1}</h1>
          <p className="doc-lead">{inline(content.heroText)}</p>
        </Container>
      </header>
      <div className="container contact-body">
        <div className="contact-panel">
          <h2 id="form-title">{t.contactTitle}</h2>
          <p className="contact-panel-lead">{t.contactLead}</p>
          <ContactForm t={t} id="contact-form" />
        </div>
        <Sections sections={content.sections as CopySection[]} t={t} toolHref="/" />
      </div>
    </PageShell>
  );
}
