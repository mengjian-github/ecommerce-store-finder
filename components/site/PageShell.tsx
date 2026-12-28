import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { AnalyticsLoader } from "@/components/site/AnalyticsLoader";
import { skipToContent } from "@/lib/ui-strings";

/** The site's shared shell: skip link, header, the page's body, footer. */
export function PageShell({ children, tone }: { children: ReactNode; tone?: "green" }) {
  return (
    <div className={tone === "green" ? "chrome chrome-green" : "chrome"}>
      <a className="ss-skip" href="#main">{skipToContent}</a>
      <SiteHeader />
      <AnalyticsLoader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
