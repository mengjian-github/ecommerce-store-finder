import type { ReactNode } from "react";
import { Container, inline } from "@/components/Layout";
import type { UiStrings } from "@/lib/ui-strings";

export type CopySection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
  steps?: { title?: string; body?: string }[];
  table?: {
    columns?: string[];
    rows?: { cells?: string[]; sourceUrl?: string }[];
    caption?: string;
    checked?: string;
    lastCheckedAt?: string;
  };
  cta?: { label?: string; href?: string };
  ctas?: { label?: string; href?: string; primary?: boolean }[];
  checked?: string;
  lastCheckedAt?: string;
};

export type CopyCta = { label?: string; href?: string; primary?: boolean };

export function paragraphs(text?: string): ReactNode {
  if (!text) return null;
  return String(text)
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part, index) => <p key={index}>{inline(part)}</p>);
}

export function checkedDate(section: CopySection): string | undefined {
  return section.lastCheckedAt ?? section.checked ?? section.table?.lastCheckedAt ?? section.table?.checked;
}

export function CopyTable({ section, t }: { section: CopySection; t: UiStrings }) {
  const table = section.table;
  if (!table || !table.columns?.length) return null;
  const date = checkedDate(section);
  return (
    <figure className="copy-table">
      {table.caption ? <figcaption className="copy-table-caption">{table.caption}</figcaption> : null}
      <div className="ss-scroll copy-table-scroll">
        <table>
          <thead>
            <tr>
              {table.columns.map((col) => (
                <th key={col} scope="col">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row, r) => (
              <tr key={r}>
                {(row.cells ?? []).map((cell, c) => {
                  const isSource = c === (row.cells?.length ?? 1) - 1 && row.sourceUrl;
                  return (
                    <td key={c} data-label={table.columns?.[c] ?? ""}>
                      {isSource ? (
                        <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                          {cell}
                        </a>
                      ) : (
                        cell
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {date ? (
        <p className="copy-table-date">
          {t.checkedPrefix} <time dateTime={date}>{date}</time>
        </p>
      ) : null}
    </figure>
  );
}

export function SectionBlock({
  section,
  t,
  toolHref,
  as: Tag = "section",
}: {
  section: CopySection;
  t: UiStrings;
  toolHref: string;
  as?: "section" | "article" | "div";
}) {
  const cta =
    section.cta ??
    section.ctas?.[0] ??
    (section.id === "closing" ? { href: toolHref } : undefined);
  const ctaHref = cta?.href === "#tool" || !cta?.href ? toolHref : cta.href;
  const ctaLabel = cta?.label ?? t.toolCta;
  return (
    <Tag className="copy-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      {section.title ? (
        <h2 id={`${section.id}-title`} className="copy-section-title">
          {section.title}
        </h2>
      ) : null}
      {section.body ? <div className="copy-section-body">{paragraphs(section.body)}</div> : null}
      {section.items?.length ? (
        <ul className="copy-items">
          {section.items.map((item, index) => (
            <li key={index} className="copy-item">
              {item.title ? <h3>{item.title}</h3> : null}
              {paragraphs(item.body)}
            </li>
          ))}
        </ul>
      ) : null}
      {section.steps?.length ? (
        <ol className="copy-steps">
          {section.steps.map((step, index) => (
            <li key={index} className="copy-step">
              {step.title ? <h3>{step.title}</h3> : null}
              {paragraphs(step.body)}
            </li>
          ))}
        </ol>
      ) : null}
      <CopyTable section={section} t={t} />
      {cta ? (
        <p className="copy-section-cta">
          <a className="btn btn-primary" href={ctaHref}>
            {ctaLabel}
          </a>
        </p>
      ) : null}
      {(section.ctas ?? []).slice(1).map((extra, index) =>
        extra.href && extra.label ? (
          <p key={index} className="copy-section-cta">
            <a className={extra.primary ? "btn btn-primary" : "btn btn-secondary"} href={extra.href}>
              {extra.label}
            </a>
          </p>
        ) : null,
      )}
    </Tag>
  );
}

/** Renders the page's approved sections in the array's own order. */
export function Sections({
  sections,
  t,
  toolHref,
}: {
  sections: CopySection[];
  t: UiStrings;
  toolHref: string;
}) {
  return (
    <div className="copy-sections">
      {sections.map((section, index) => (
        <SectionBlock
          key={section.id}
          section={section}
          t={t}
          toolHref={toolHref}
          as={section.id === "closing" ? "div" : "section"}
        />
      ))}
    </div>
  );
}

/** The page's approved top-level CTAs, rendered in order; the first (or one marked primary) is the filled button. */
export function CtaRow({ ctas }: { ctas?: CopyCta[] }) {
  if (!ctas?.length) return null;
  const firstPrimary = ctas.findIndex((cta) => cta.primary);
  return (
    <p className="page-ctas">
      {ctas.map((cta, index) => (
        <a
          key={index}
          className={index === firstPrimary ? "btn btn-primary" : "btn btn-secondary"}
          href={cta.href ?? "#tool"}
        >
          {cta.label}
        </a>
      ))}
    </p>
  );
}

export function PageIntro({ children }: { children: ReactNode }) {
  return (
    <div className="page-intro">
      <Container>{children}</Container>
    </div>
  );
}
