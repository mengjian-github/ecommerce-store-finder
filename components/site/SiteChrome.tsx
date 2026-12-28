"use client";

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";
import { menuLabel } from "@/lib/ui-strings";

type NavLink = { label?: string; title?: string; href?: string; path?: string };
type FooterGroup = { label?: string; title?: string; links?: NavLink[] };

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="28" height="28" rx="6" fill="#FDFCF7" />
      <rect x="5" y="6" width="18" height="3.4" rx="1" fill="#2F5E6B" />
      <rect x="5" y="10.8" width="18" height="3.4" rx="1" fill="#5E6A33" />
      <rect x="5" y="15.6" width="18" height="3.4" rx="1" fill="#6A4630" />
      <rect x="5" y="20.4" width="18" height="3.4" rx="1" fill="#9A3B52" />
    </svg>
  );
}

function linkLabel(link: NavLink): string {
  return String(link.label ?? link.title ?? "");
}
function linkHref(link: NavLink): string {
  return String(link.href ?? link.path ?? "#");
}

function samePage(currentPath: string, href: string): boolean {
  const path = currentPath.replace(/\/index\.html$/, "");
  return path === href || (href !== "/" && path === `${href}/`) || (href === "/" && (path === "/" || path === ""));
}

export function SiteHeader({ config = siteConfig, currentPath }: { config?: SiteConfig; currentPath?: string }) {
  const pathname = usePathname() ?? "";
  const here = currentPath ?? pathname;
  const cfg = config as unknown as {
    nav?: NavLink[];
    brandName?: string;
    siteName?: string;
    name?: string;
    brandLogo?: string;
  };
  const nav = cfg.nav ?? [];
  const links = nav.map((link) => {
    const href = linkHref(link);
    return (
      <a key={href} href={href} aria-current={samePage(here, href) ? "page" : undefined}>
        {linkLabel(link)}
      </a>
    );
  });
  const brandName = cfg.brandName ?? cfg.siteName ?? cfg.name ?? "Ecommerce Store Finder";
  const logo = cfg.brandLogo
    ? <img src={cfg.brandLogo} alt="" width={32} height={32} className="brand-logo" />
    : <BrandMark />;
  return (
    <Header
      className="site-header"
      brand={<Brand name={brandName} logo={logo} />}
      links={links}
      menuLabel={menuLabel}
    />
  );
}

export function SiteFooter({ config = siteConfig }: { config?: SiteConfig }) {
  const cfg = config as unknown as {
    footerGroups?: FooterGroup[];
    footerNote?: string;
    brandName?: string;
    siteName?: string;
    name?: string;
  };
  const groups = cfg.footerGroups ?? [];
  const brandName = cfg.brandName ?? cfg.siteName ?? cfg.name ?? "Ecommerce Store Finder";
  return (
    <Footer
      className="site-footer"
      smallprint={
        <>
          <p className="site-footer-brand">
            <span className="site-footer-mark">
              <BrandMark />
            </span>
            <span>{brandName}</span>
          </p>
          {cfg.footerNote ? <p className="site-footer-note">{cfg.footerNote}</p> : null}
        </>
      }
    >
      {groups.map((group, index) => (
        <div className="site-footer-group" key={String(group.label ?? group.title ?? index)}>
          <p className="site-footer-title">{String(group.label ?? group.title ?? "")}</p>
          <ul>
            {(group.links ?? []).map((link) => {
              const href = linkHref(link);
              return (
                <li key={href}>
                  <a href={href}>{linkLabel(link)}</a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
