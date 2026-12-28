import type { PageContent } from "@/lib/content";
import { DocPage } from "@/components/site/DocPage";

export default function CookiesPage({ content }: { content: PageContent }) {
  return <DocPage content={content} />;
}
