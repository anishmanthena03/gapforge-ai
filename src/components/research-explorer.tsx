"use client";
import { Collect } from "./paper-tray";
import { Save } from "./projects";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ExternalLink,
  Filter,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import type { Paper } from "@/lib/openalex.mjs";
type Result = {
  papers: Paper[];
  total: number | null;
  provider: string;
  query: string;
};
const suggestions = [
  "counterfactual robot imitation learning",
  "large language model evaluation",
  "efficient machine learning inference",
];
export function ResearchExplorer() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [count, setCount] = useState("20");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [openAbstracts, setOpenAbstracts] = useState<string[]>([]);
  const activeRequest = useRef<AbortController | null>(null);
  const [sort, setSort] = useState<"relevance" | "newest" | "citations">(
    "relevance",
  );
  const [openOnly, setOpenOnly] = useState(false);
  const search = useCallback(
    async (q: string) => {
      if (q.trim().length < 3) {
        setError("Enter at least 3 characters.");
        return;
      }
      activeRequest.current?.abort();
      const controller = new AbortController();
      activeRequest.current = controller;
      setBusy(true);
      setError("");
      setResult(null);
      setOpenAbstracts([]);
      const url = new URL("/api/search", window.location.origin);
      url.searchParams.set("q", q.trim());
      url.searchParams.set("count", count);
      if (from) url.searchParams.set("from", from);
      if (to) url.searchParams.set("to", to);
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.headers.get("content-type")?.includes("application/json"))
          throw Error(
            "Search API unavailable on this host. Open the Next.js server version of GapForge.",
          );
        const payload = await response.json();
        if (!response.ok)
          throw new Error(payload.error || "Unable to search papers.");
        setResult(payload);
        setOpenOnly(false);
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Unable to search papers.");
      } finally {
        if (activeRequest.current === controller) {
          setBusy(false);
          activeRequest.current = null;
        }
      }
    },
    [from, to, count],
  );
  useEffect(() => {
    const q = params.get("q");
    const timer = window.setTimeout(() => {
      if (q && q.trim().length >= 3) {
        setQuery(q);
        void search(q);
      }
    }, 0);
    return () => {
      window.clearTimeout(timer);
      activeRequest.current?.abort();
    };
  }, [params, search]);
  const display = (result?.papers ?? [])
    .filter((p) => !openOnly || p.isOpenAccess)
    .sort((a, b) =>
      sort === "newest"
        ? (b.year ?? 0) - (a.year ?? 0)
        : sort === "citations"
          ? (b.citedByCount ?? 0) - (a.citedByCount ?? 0)
          : 0,
    );
  return (
    <div className="explorer">
      <form
        className="research-form"
        onSubmit={(e) => {
          e.preventDefault();
          void search(query);
        }}
      >
        <label htmlFor="research-q" className="field-label">
          YOUR RESEARCH QUESTION
        </label>
        <div className="question-entry">
          <Search size={22} />
          <textarea
            id="research-q"
            rows={2}
            minLength={3}
            maxLength={300}
            placeholder="What would you like to investigate?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="form-actions">
          <div className="filters">
            <label>
              <CalendarDays size={16} /> From{" "}
              <input
                type="number"
                min={1800}
                max={new Date().getFullYear() + 1}
                placeholder="Year"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-label="Starting publication year"
              />
            </label>
            <label>
              To{" "}
              <input
                type="number"
                min={1800}
                max={new Date().getFullYear() + 1}
                placeholder="Year"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-label="Ending publication year"
              />
            </label>
            <label>
              <Filter size={15} /> Papers{" "}
              <select
                aria-label="Number of papers"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="30">30</option>
                <option value="50">50</option>
              </select>
            </label>
          </div>
          <button type="submit" disabled={busy} className="primary-button">
            {busy ? (
              <>
                <LoaderCircle className="spin" size={17} /> Searching…
              </>
            ) : (
              <>
                Search literature <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </form>
      <Save question={() => query} />
      {!result && !busy && !error && (
        <div className="starter">
          <div className="starter-symbol">
            <BookOpen size={30} />
          </div>
          <h2>Start with a research question</h2>
          <p>
            Search OpenAlex with Crossref as backup. Abstracts and citation
            counts appear when available.
          </p>
          <div className="suggestions">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuery(s);
                  void search(s);
                }}
              >
                {s} <ArrowUpRight size={13} />
              </button>
            ))}
          </div>
        </div>
      )}
      {busy && (
        <div className="loading-box" role="status">
          <LoaderCircle className="spin" size={24} />
          <h3>Searching literature…</h3>
          <p>
            Retrieving public academic metadata. Results depend on provider
            availability.
          </p>
          <div className="loading-skeleton" />
          <div className="loading-skeleton small" />
        </div>
      )}
      {error && (
        <div role="alert" className="error-box">
          <X size={21} />
          <div>
            <strong>Search could not finish</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      {result && (
        <section className="results">
          <div className="results-head">
            <div>
              <span className="eyebrow">
                RESEARCH RESULTS / {result.provider}
              </span>
              <h2>
                Literature findings{" "}
                <span className="muted-count">
                  {result.total == null
                    ? ""
                    : `· ${result.total.toLocaleString()} matches`}
                </span>
              </h2>
              <p>
                Showing {display.length} of {result.papers.length} retrieved
                records. Relevance reflects {result.provider} search order.
              </p>
            </div>
            <div className="result-controls">
              <Link
                className="secondary-button"
                href={`/research/map?q=${encodeURIComponent(result.query)}`}
              >
                Map citations
              </Link>
              {result.provider === "OpenAlex" && (
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={openOnly}
                    onChange={(e) => setOpenOnly(e.target.checked)}
                  />{" "}
                  Open access
                </label>
              )}
              <label className="sort-select">
                <SlidersHorizontal size={15} />
                <select
                  aria-label="Sort papers"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as typeof sort)}
                >
                  <option value="relevance">Relevance</option>
                  <option value="newest">Newest</option>
                  <option value="citations">Most cited</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </div>
          {display.length === 0 ? (
            <div className="empty-state">
              No matching papers in the retrieved set. Try removing a filter or
              broadening the query.
            </div>
          ) : (
            <div className="paper-list">
              {display.map((p, i) => (
                <article className="paper-card" key={p.id}>
                  <div className="paper-index">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div className="paper-body">
                    <div className="paper-meta">
                      <span>{p.year ?? "Year unavailable"}</span>
                      {p.venue && (
                        <>
                          <span className="bullet">·</span>
                          <span>{p.venue}</span>
                        </>
                      )}
                      {p.isOpenAccess && (
                        <span className="oa-tag">OPEN ACCESS</span>
                      )}
                    </div>
                    <h3>{p.title}</h3>
                    <p className="paper-authors">
                      {p.authors.length
                        ? p.authors.join(", ")
                        : "Authors not available"}
                    </p>
                    {p.abstract && (
                      <div>
                        <p
                          className={`abstract ${openAbstracts.includes(p.id) ? "expanded" : ""}`}
                        >
                          {p.abstract}
                        </p>
                        {p.abstract.length > 280 && (
                          <button
                            className="text-button"
                            onClick={() =>
                              setOpenAbstracts((x) =>
                                x.includes(p.id)
                                  ? x.filter((y) => y !== p.id)
                                  : [...x, p.id],
                              )
                            }
                          >
                            {openAbstracts.includes(p.id)
                              ? "Show less"
                              : "Read abstract"}{" "}
                            <ChevronDown size={13} />
                          </button>
                        )}
                      </div>
                    )}
                    {!p.abstract && (
                      <p className="unavailable">
                        No abstract available from OpenAlex.
                      </p>
                    )}
                    <div className="paper-footer">
                      <Collect paper={p} />
                      <span>
                        {p.citedByCount == null
                          ? "Citations unavailable"
                          : `${p.citedByCount.toLocaleString()} citations`}
                      </span>
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View publication <ExternalLink size={14} />
                        </a>
                      )}
                      {p.openAccessUrl && (
                        <a
                          href={p.openAccessUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open-access copy <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="research-disclaimer">
            Metadata comes from {result.provider} and may be incomplete.
            Citation counts change over time; finding a paper is not evidence of
            the validity of its claims. Consult full publications before drawing
            scientific conclusions.
          </p>
        </section>
      )}
    </div>
  );
}
