// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: the directory tool's labels, buttons, placeholders and result
// states, aria-labels, the header's and footer's own words, the contact
// form's words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (siteConfig.language here) and passes uiStringsFor(language) to its "use
// client" tool as a prop; the tool renders t.someKey. This module imports
// nothing, so a client component that does import it ships only these
// strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  searchLabel: "Search the directory",
  searchPlaceholder: "Brand, domain, category or product…",
  categoryLabel: "Category",
  allCategories: "All categories",
  clearFilters: "Clear filters",
  resetFilters: "Reset filters",
  resultsAll: "14 stores",
  resultsCount: "{count} stores",
  resultsOne: "1 store",
  shortlistEmpty: "Shortlist empty",
  compareSummary: "Compare {count} of 3",
  shortlistStatus: "{saved} · {compare}",
  shortlistHeading: "Your shortlist",
  trySample: "Try sample: coffee",
  exportFailed: "This browser could not write the file — try Export CSV again",
  storageBlocked: "This browser blocks local storage — your shortlist lasts for this tab only",
  emptyNamed: "No store matches “{query}”",
  checkedLabel: "Signals checked",
  sourceLabel: "Source",
  visitStore: "Open storefront",
  saveStore: "Save {name} to shortlist",
  unsaveStore: "Remove {name} from shortlist",
  compareStore: "Compare {name}",
  hideStore: "Remove {name} from comparison",
  colChecked: "Checked",
  colPlatform: "Platform signal",
  countNote: "Platform signals read from each store's own public storefront.",
  compareRowStore: "Store",
  compareRowChecked: "Checked",
  inCompare: "Added",

  shortlistInline: "Shortlist {count}",
  emptyTitle: "No store matches that search",
  emptyBody: "Try a shorter search, a brand name, or clear the filters to see the whole directory.",
  colStore: "Store",
  colCategory: "Category",
  colDomain: "Domain",
  colFocus: "Product focus",
  colActions: "Actions",
  saveToShortlist: "Save",
  savedToShortlist: "Saved",
  removeFromShortlist: "Remove",
  compareAdd: "Compare",
  compareRemove: "×",
  compareHeading: "Compare saved stores",
  compareFull: "Compare holds three stores — remove one to add another.",
  exportCsvEmpty: "Export CSV — no rows match",
  compareRowCategory: "Category",
  compareRowFocus: "Product focus",
  compareRowPlatform: "Platform signal",
  compareRowSource: "Source",
  shortlistCount: "{count} saved",
  exportCsv: "Export CSV",
  exportNote: "Downloads your filtered view of the directory.",
  exportDone: "CSV downloaded — {count} stores.",
  exportEmpty: "Nothing to export yet: no store matches the current search.",
  csvStore: "Store",
  csvCategory: "Category",
  csvDomain: "Domain",
  csvFocus: "Product focus",
  csvPlatform: "Platform signal",
  csvSource: "Source",
  csvChecked: "Checked",
  checkedPrefix: "Signals checked",
  toolLabel: "Store directory search",
  toolCta: "Search the directory",
  contactTitle: "Send us a message",
  contactLead: "Tell us what you were looking for, or what the directory should cover next.",
  contactName: "Your name",
  contactNameOptional: "(optional)",
  contactEmail: "Your email",
  contactEmailHint: "So we can reply. We never share it.",
  contactMessage: "Your message",
  contactSubmit: "Send message",
  contactSending: "Sending…",
  contactSuccess: "Thanks — your message is stored and we will reply by email.",
  contactError: "Something went wrong storing your message. Please try again.",
  contactInvalid: "Please add a message, and an email address we can reply to.",
  contactEmptyMessage: "Write a short message first — what were you looking for?",
  faqHeading: "Frequently asked questions",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;

/** Chrome-only strings used by server components that take no language prop. */
export const skipToContent: string = primary.skipToContent;
export const menuLabel: string = primary.menuLabel;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code. The site serves English only. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.resultsCount, { count: 6 }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it. */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
