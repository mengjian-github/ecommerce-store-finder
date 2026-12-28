import type { PageContent } from "@/lib/content";
import { DocPage } from "@/components/site/DocPage";

export default function TermsPage({ content }: { content: PageContent }) {
  return <DocPage content={content} />;
}
