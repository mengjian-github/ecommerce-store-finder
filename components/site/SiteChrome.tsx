"use client";

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";
import { menuLabel } from "@/lib/ui-strings";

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

function samePage(currentPath: string, href: string): boolean {
  const path = currentPath.replace(/\/index\.html$/, "");
  return path === href || (href !== "/" && path === `${href}/`) || (href === "/" && (path === "/" || path === ""));
}

export function SiteHeader({ config = siteConfig, currentPath }: { config?: SiteConfig; currentPath?: string }) {
  const pathname = usePathname() ?? "";
  const here = currentPath ?? pathname;
  const nav = config.nav;
  const links = nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={samePage(here, link.href) ? "page" : undefined}>
      {link.label}
    </a>
  ));
  const brandName = config.brandName;
  const logo = config.brandLogo
    ? <img src={config.brandLogo} alt="" width={32} height={32} className="brand-logo" />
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
  const groups = config.footerGroups ?? [];
  const brandName = config.brandName;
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
          {config.footerNote ? <p className="site-footer-note">{config.footerNote}</p> : null}
        </>
      }
    >
      {groups.map((group) => (
        <div className="site-footer-group" key={group.title}>
          <p className="site-footer-title">{group.title}</p>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
