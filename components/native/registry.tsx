import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";
import AboutPage from "./AboutPage";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import EcommerceStoreExamplesPage from "./EcommerceStoreExamplesPage";
import HowToFindShopifyStoresPage from "./HowToFindShopifyStoresPage";
import CookiesPage from "./CookiesPage";
import PrivacyPage from "./PrivacyPage";
import ShopifyStoreListPage from "./ShopifyStoreListPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/about/": AboutPage,
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/ecommerce-store-examples/": EcommerceStoreExamplesPage,
  "/how-to-find-shopify-stores/": HowToFindShopifyStoresPage,
  "/privacy/": PrivacyPage,
  "/shopify-store-list/": ShopifyStoreListPage,
  "/terms/": TermsPage,
};

