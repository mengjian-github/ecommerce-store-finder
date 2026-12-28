// The store directory rows the tool searches, filters and exports.
// One record per row shown in the site's coverage tables.

export type StoreRecord = {
  key: string;
  name: string;
  domain: string;
  category: "Apparel" | "Home" | "Coffee" | "Beauty";
  focus: string;
  platform: string;
  source: string;
  sourceUrl: string;
  checked: string;
};

export const STORE_CATEGORIES = ["Apparel", "Home", "Coffee", "Beauty"] as const;

export const STORE_RECORDS: StoreRecord[] = [
  { key: "allbirds", name: "Allbirds", domain: "www.allbirds.com", category: "Apparel", focus: "Footwear and apparel", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.allbirds.com/", checked: "2026-12-28" },
  { key: "gymshark", name: "Gymshark", domain: "www.gymshark.com", category: "Apparel", focus: "Activewear", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.gymshark.com/", checked: "2026-12-28" },
  { key: "tentree", name: "Tentree", domain: "www.tentree.com", category: "Apparel", focus: "Everyday apparel", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.tentree.com/", checked: "2026-12-28" },
  { key: "brooklinen", name: "Brooklinen", domain: "www.brooklinen.com", category: "Home", focus: "Bedding and bath textiles", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.brooklinen.com/", checked: "2026-12-28" },
  { key: "boll-and-branch", name: "Boll & Branch", domain: "www.bollandbranch.com", category: "Home", focus: "Bedding and home textiles", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.bollandbranch.com/", checked: "2026-12-28" },
  { key: "blueland", name: "Blueland", domain: "www.blueland.com", category: "Home", focus: "Cleaning products and refills", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.blueland.com/", checked: "2026-12-28" },
  { key: "ruggable", name: "Ruggable", domain: "ruggable.com", category: "Home", focus: "Washable rugs", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://ruggable.com/", checked: "2026-12-28" },
  { key: "death-wish-coffee", name: "Death Wish Coffee", domain: "www.deathwishcoffee.com", category: "Coffee", focus: "Coffee beans and blends", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.deathwishcoffee.com/", checked: "2026-12-28" },
  { key: "stumptown-coffee", name: "Stumptown Coffee Roasters", domain: "www.stumptowncoffee.com", category: "Coffee", focus: "Roasted coffee and blends", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.stumptowncoffee.com/", checked: "2026-12-28" },
  { key: "intelligentsia-coffee", name: "Intelligentsia Coffee", domain: "www.intelligentsia.com", category: "Coffee", focus: "Specialty coffee", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.intelligentsia.com/", checked: "2026-12-28" },
  { key: "glossier", name: "Glossier", domain: "www.glossier.com", category: "Beauty", focus: "Skin care and makeup", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.glossier.com/", checked: "2026-12-28" },
  { key: "kylie-cosmetics", name: "Kylie Cosmetics", domain: "kyliecosmetics.com", category: "Beauty", focus: "Cosmetics and lip products", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://kyliecosmetics.com/", checked: "2026-12-28" },
  { key: "rare-beauty", name: "Rare Beauty", domain: "www.rarebeauty.com", category: "Beauty", focus: "Makeup and cosmetics", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.rarebeauty.com/", checked: "2026-12-28" },
  { key: "beardbrand", name: "Beardbrand", domain: "www.beardbrand.com", category: "Beauty", focus: "Beard care and grooming", platform: "Likely Shopify", source: "Open source", sourceUrl: "https://www.beardbrand.com/", checked: "2026-12-28" },
];

export const CATEGORIES: readonly CategoryFilter[] = ["All", ...STORE_CATEGORIES];
export const STORES = STORE_RECORDS;

export type CategoryFilter = "All" | (typeof STORE_CATEGORIES)[number];

// The shelf colour bars of the approved design: the only graphic motif.
export const CATEGORY_BARS: Record<StoreRecord["category"], string> = {
  Apparel: "#2F5E6B",
  Home: "#5E6A33",
  Coffee: "#6A4630",
  Beauty: "#9A3B52",
};

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

export function filterStores(rows: StoreRecord[], query: string, category: string): StoreRecord[] {
  const q = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (category !== "All" && row.category !== category) return false;
    if (!q) return true;
    return [row.name, row.domain, row.category, row.focus, row.platform, row.source]
      .some((value) => value.toLowerCase().includes(q));
  });
}
