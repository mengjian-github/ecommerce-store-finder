"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ToolFrame } from "@/components/Layout";
import {
  CATEGORIES,
  CATEGORY_BARS,
  STORES,
  formatMessage,
  type CategoryFilter,
  type StoreRecord,
} from "@/lib/store-directory";
import { VerifiedSamplePanel } from "@/components/ToolResults";
import type { UiStrings } from "@/lib/ui-strings";

const SHORTLIST_KEY = "esf.shortlist.v1";
const COMPARE_KEY = "esf.compare.v1";

function readKeys(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string" && STORES.some((s) => s.key === v));
  } catch {
    return [];
  }
}

function writeKeys(key: string, values: string[]): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

export default function StoreDirectoryTool({
  strings: t,
  initialCategory = "All",
}: {
  strings: UiStrings;
  initialCategory?: CategoryFilter;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [runState, setRunState] = useState<"idle" | "working" | "success">("idle");
  const runTimerRef = useRef<number | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const savedRef = useRef(false);

  useEffect(() => {
    setShortlist(readKeys(SHORTLIST_KEY));
    setCompare(readKeys(COMPARE_KEY).slice(0, 3));
    setHydrated(true);
    savedRef.current = true;
  }, []);

  useEffect(() => {
    if (!savedRef.current) return;
    if (!writeKeys(SHORTLIST_KEY, shortlist)) setStatus(t.storageBlocked);
  }, [shortlist, t.storageBlocked]);

  useEffect(() => {
    if (!savedRef.current) return;
    if (!writeKeys(COMPARE_KEY, compare)) setStatus(t.storageBlocked);
  }, [compare, t.storageBlocked]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORES.filter((row) => {
      if (category !== "All" && row.category !== category) return false;
      if (!q) return true;
      return [row.name, row.domain, row.category, row.focus, row.platform, row.sourceUrl]
        .some((value) => value.toLowerCase().includes(q));
    });
  }, [query, category]);

  const shortlistRows = useMemo(
    () => shortlist.map((k) => STORES.find((r) => r.key === k)).filter((r): r is StoreRecord => Boolean(r)),
    [shortlist],
  );
  const compareRows = useMemo(
    () => compare.map((k) => STORES.find((r) => r.key === k)).filter((r): r is StoreRecord => Boolean(r)),
    [compare],
  );

  function toggleShortlist(key: string) {
    setShortlist((curr) => {
      const next = curr.includes(key) ? curr.filter((k) => k !== key) : [...curr, key];
      return next;
    });
  }

  function toggleCompare(key: string) {
    if (compare.includes(key)) {
      setCompare((curr) => curr.filter((k) => k !== key));
      setStatus("");
      return;
    }
    if (compare.length >= 3) {
      setStatus(t.compareFull);
      return;
    }
    setCompare((curr) => [...curr, key]);
    setStatus("");
  }

  function resetFilters() {
    setQuery("");
    setCategory("All");
    setStatus("");
    setRunState("idle");
  }

  function runToolAction() {
    if (runTimerRef.current !== null) window.clearTimeout(runTimerRef.current);
    setQuery("coffee");
    setCategory("All");
    setStatus("");
    setRunState("working");
    runTimerRef.current = window.setTimeout(() => {
      runTimerRef.current = null;
      setRunState("success");
    }, 200);
  }

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) window.clearTimeout(runTimerRef.current);
    };
  }, []);

  function exportCsv() {
    if (filtered.length === 0) {
      setStatus(t.exportEmpty);
      return;
    }
    const rows = compareRows.length > 0 ? compareRows : filtered;
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = [t.csvStore, t.csvDomain, t.csvCategory, t.csvFocus, t.csvPlatform, t.csvSource, t.csvChecked];
    const lines = [
      header.map(escape).join(","),
      ...rows.map((row) =>
        [row.name, row.domain, row.category, row.focus, row.platform, row.sourceUrl, row.checked]
          .map(escape)
          .join(","),
      ),
    ];
    try {
      const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "store-shortlist.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setStatus(formatMessage(t.exportDone, { count: rows.length }));
    } catch {
      setStatus(t.exportFailed);
    }
  }

  const countLabel = filtered.length === 1 ? t.resultsOne : formatMessage(t.resultsCount, { count: filtered.length });
  const savedLabel = shortlist.length ? formatMessage(t.shortlistCount, { count: shortlist.length }) : t.shortlistEmpty;
  const compareLabel = formatMessage(t.compareSummary, { count: hydrated ? compare.length : 0 });
  const summaryLine = formatMessage(t.shortlistStatus, { saved: savedLabel, compare: compareLabel });
  const compareFull = compare.length >= 3;

  return (
    <div
      className="dir-tool"
      data-capability="store-directory-search"
      data-operation="dataset-query"
      data-state={runState === "working" ? "working" : filtered.length === 0 ? "empty" : "success"}
    >
      <ToolFrame state={runState === "working" ? "working" : runState === "success" ? "success" : "idle"} className="dir-frame">
        <div className="dir-controls">
          <div className="dir-search-row">
            <label className="dir-search-label" htmlFor="dir-search-input">
              <span>{t.searchLabel}</span>
              <input
                id="dir-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                autoComplete="off"
              />
            </label>
            <button
              type="button"
              className="dir-sample-btn"
              data-jtbd-action="true"
              onClick={runToolAction}
            >
              {t.trySample}
            </button>
          </div>
          <div className="dir-chips" role="group" aria-label={t.categoryLabel}>
            {CATEGORIES.map((chip) => (
              <button
                key={chip}
                type="button"
                className="dir-chip"
                data-active={category === chip ? "true" : "false"}
                data-category={chip}
                aria-pressed={category === chip}
                onClick={() => setCategory(chip)}
              >
                {chip !== "All" && (
                  <span className="cat-bar" data-cat={chip} aria-hidden="true" />
                )}
                {chip === "All" ? t.allCategories : chip}
              </button>
            ))}
          </div>
        </div>

        <div className="dir-toolbar">
          <div className="dir-toolbar-text">
            <p className="dir-count" data-testid="result-count" aria-live="polite">
              {countLabel}
            </p>
            <p className="dir-status" role="status" aria-live="polite">
              {status || summaryLine}
            </p>
          </div>
          <div className="dir-toolbar-actions">
            {(query || category !== "All") && (
              <button type="button" className="btn-quiet" onClick={resetFilters}>
                {t.resetFilters}
              </button>
            )}
            <button
              type="button"
              className="btn-secondary dir-export"
              aria-disabled={filtered.length === 0}
              data-shipsite-export="csv"
              onClick={exportCsv}
            >
              {filtered.length === 0 ? t.exportCsvEmpty : t.exportCsv}
            </button>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="dir-result ss-scroll" data-tool-output data-state={runState === "working" ? "working" : "ready"}>
            <table className="dir-table">
              <thead>
                <tr>
                  <th scope="col">{t.colStore}</th>
                  <th scope="col">{t.colCategory}</th>
                  <th scope="col">{t.colFocus}</th>
                  <th scope="col">{t.colPlatform}</th>
                  <th scope="col">{t.colChecked}</th>
                  <th scope="col">{t.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const inShortlist = shortlist.includes(row.key);
                  const inCompare = compare.includes(row.key);
                  const isOpen = expanded === row.key;
                  const bar = CATEGORY_BARS[row.category];
                  return (
                    <StoreRowFragment
                      key={row.key}
                      row={row}
                      bar={bar}
                      t={t}
                      inShortlist={inShortlist}
                      inCompare={inCompare}
                      compareFull={compareFull}
                      isOpen={isOpen}
                      onToggleDetails={() => setExpanded(isOpen ? null : row.key)}
                      onToggleShortlist={() => toggleShortlist(row.key)}
                      onToggleCompare={() => toggleCompare(row.key)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dir-empty" role="region" aria-label={t.emptyTitle} data-tool-output data-state="empty">
            <p className="dir-empty-title">{query ? formatMessage(t.emptyNamed, { query }) : t.emptyTitle}</p>
            <p className="dir-empty-body">{t.emptyBody}</p>
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              {t.resetFilters}
            </button>
          </div>
        )}

        <p className="dir-count-note">{t.countNote}</p>

        {runState === "success" && (
          <VerifiedSamplePanel
            title="Verified store examples"
            note="These are real, checked rows from our store directory — open each store to verify the result yourself."
            rows={STORES.filter((row) => row.category === "Coffee")}
          />
        )}
      </ToolFrame>

      {shortlistRows.length > 0 && (
        <section className="dir-shortlist" aria-label={t.shortlistHeading}>
          <div className="dir-shortlist-head">
            <h2>{t.shortlistHeading}</h2>
            <p>{savedLabel}</p>
          </div>
          <ul className="dir-shortlist-list">
            {shortlistRows.map((row) => (
              <li key={row.key}>
                <span className="cat-bar" data-cat={row.category} aria-hidden="true" />
                <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {row.name}
                </a>
                <button
                  type="button"
                  className="btn-quiet"
                  aria-label={formatMessage(t.unsaveStore, { name: row.name })}
                  onClick={() => toggleShortlist(row.key)}
                >
                  {t.removeFromShortlist}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {compareRows.length > 0 && (
        <section className="dir-compare" data-testid="compare-table" aria-label={t.compareHeading}>
          <h2>{t.compareHeading}</h2>
          <div className="ss-scroll">
            <table className="dir-compare-table">
              <thead>
                <tr>
                  <th scope="col">{t.compareRowStore}</th>
                  {compareRows.map((row) => (
                    <th key={row.key} scope="col">
                      <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">{row.name}</a>
                      <button
                        type="button"
                        className="btn-quiet"
                        aria-label={formatMessage(t.hideStore, { name: row.name })}
                        onClick={() => toggleCompare(row.key)}
                      >
                        {t.removeFromShortlist}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t.compareRowCategory}</th>
                  {compareRows.map((row) => <td key={row.key}>{row.category}</td>)}
                </tr>
                <tr>
                  <th scope="row">{t.compareRowFocus}</th>
                  {compareRows.map((row) => <td key={row.key}>{row.focus}</td>)}
                </tr>
                <tr>
                  <th scope="row">{t.compareRowPlatform}</th>
                  {compareRows.map((row) => <td key={row.key}>{row.platform}</td>)}
                </tr>
                <tr>
                  <th scope="row">{t.compareRowChecked}</th>
                  {compareRows.map((row) => <td key={row.key}><time dateTime={row.checked}>{row.checked}</time></td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function StoreRowFragment({
  row,
  bar,
  t,
  inShortlist,
  inCompare,
  compareFull,
  isOpen,
  onToggleDetails,
  onToggleShortlist,
  onToggleCompare,
}: {
  row: StoreRecord;
  bar: string;
  t: UiStrings;
  inShortlist: boolean;
  inCompare: boolean;
  compareFull: boolean;
  isOpen: boolean;
  onToggleDetails: () => void;
  onToggleShortlist: () => void;
  onToggleCompare: () => void;
}) {
  const detailId = `store-detail-${row.key.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <>
      <tr data-store={row.key} data-expanded={isOpen ? "true" : "false"}>
        <th scope="row" data-label={t.colStore}>
          <span className="cat-bar" style={{ background: bar }} aria-hidden="true" />
          <button
            type="button"
            className="store-detail-btn"
            aria-expanded={isOpen}
            aria-controls={detailId}
            onClick={onToggleDetails}
          >
            {row.name}
          </button>
        </th>
        <td data-label={t.colCategory}>{row.category}</td>
        <td data-label={t.colFocus}>{row.focus}</td>
        <td data-label={t.colPlatform}>{row.platform}</td>
        <td data-label={t.colChecked}><time dateTime={row.checked}>{row.checked}</time></td>
        <td data-label={t.colActions} className="dir-row-actions">
          <button
            type="button"
            className="btn-chip"
            data-saved={inShortlist ? "true" : "false"}
            aria-pressed={inShortlist}
            aria-label={formatMessage(inShortlist ? t.unsaveStore : t.saveStore, { name: row.name })}
            onClick={onToggleShortlist}
          >
            {inShortlist ? t.removeFromShortlist : t.saveToShortlist}
          </button>
          <button
            type="button"
            className="btn-chip"
            data-active={inCompare ? "true" : "false"}
            aria-disabled={!inCompare && compareFull}
            aria-pressed={inCompare}
            aria-label={formatMessage(t.compareStore, { name: row.name })}
            onClick={onToggleCompare}
          >
            {inCompare ? t.inCompare : t.compareAdd}
          </button>
        </td>
      </tr>
      {isOpen && (
        <tr className="dir-detail-row">
          <td colSpan={6} id={detailId}>
            <div className="dir-detail-panel" data-store-detail={row.key}>
              <p><strong>{t.colFocus}:</strong> {row.focus}</p>
              <p><strong>{t.colPlatform}:</strong> {row.platform}</p>
              <p><strong>{t.checkedLabel}:</strong> <time dateTime={row.checked}>{row.checked}</time></p>
              <p>
                <strong>{t.sourceLabel}:</strong>{" "}
                <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">{row.sourceUrl}</a>
              </p>
              <a className="btn-secondary" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                {t.visitStore}
              </a>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
