"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

function appendScript(src: string, attrs: Record<string, string> = {}) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

/**
 * The site's own analytics loader. Renders nothing; on a production build it
 * appends every tag configured in lib/site-config.json analyticsTags to the
 * head exactly once.
 */
export function AnalyticsLoader({ config = siteConfig }: { config?: typeof siteConfig }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (config as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;
    // Guard against React strict-mode double effects and HMR remounts.
    if (document.querySelector("script[data-analytics-loader]")) return;
    const marker = document.createElement("meta");
    marker.setAttribute("data-analytics-loader", "mounted");
    document.head.appendChild(marker);

    if (tags.ga4) {
      const w = window as unknown as {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer!.push(args);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.clarity) {
      const w = window as unknown as {
        clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
      };
      w.clarity =
        w.clarity ||
        function (...args: unknown[]) {
          (w.clarity!.q = w.clarity!.q || []).push(args);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.gtm) {
      const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    const plausible = tags.plausible;
    if (plausible?.src) {
      try {
        if (new URL(plausible.src).protocol === "https:") {
          appendScript(plausible.src, {
            "data-domain": plausible.domain ?? "",
          });
        }
      } catch {
        // An invalid plausible src is skipped, never fatal.
      }
    }
  }, [config]);

  return null;
}
