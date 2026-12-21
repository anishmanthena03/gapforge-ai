"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { CitationNode } from "@/lib/citation-map.mjs";
import type { Paper } from "@/lib/openalex.mjs";
import { paperLink } from "@/lib/connections";
const key = "gapforge.papers.v1";
function list(): CitationNode[] {
  return JSON.parse(localStorage.getItem(key) || "[]");
}
function store(records: CitationNode[]) {
  localStorage.setItem(key, JSON.stringify(records));
}
export function Collect({ paper }: { paper: Paper }) {
  const [status, setStatus] = useState("");
  return (
    <>
      <button
        className="text-button"
        onClick={() => {
          try {
            const node = {
              ...paper,
              id: paper.id.replace(/^https:\/\/openalex\.org\//i, ""),
            };
            const all = list();
            if (!all.some((n) => n.id === node.id)) store([node, ...all]);
            setStatus("In paper tray");
          } catch {
            setStatus("Browser storage unavailable");
          }
        }}
      >
        + Save for map
      </button>
      {status && (
        <span role="status">
          {status}{" "}
          {status === "In paper tray" && (
            <Link href="/research/map?tray=1">Open map tray →</Link>
          )}
        </span>
      )}
    </>
  );
}
export function PaperTray({
  add,
  nodes,
  disabled,
}: {
  add: (papers: CitationNode[]) => void;
  nodes: CitationNode[];
  disabled: boolean;
}) {
  const [papers, setPapers] = useState<CitationNode[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    function sync() {
      try {
        setPapers(list());
      } catch {
        setError("Cannot read browser storage.");
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function manual(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = new FormData(e.currentTarget),
      title = String(data.get("title")).trim();
    const raw = String(data.get("link"))
      .trim()
      .replace(/^doi:\s*/i, "");
    let url;
    try {
      const u = new URL(
        /^10\.\d{4,9}\//.test(raw) ? "https://doi.org/" + raw : raw,
      );
      if (!/^https?:$/.test(u.protocol)) throw Error();
      url = u.href;
    } catch {
      setError("Enter a valid https:// or http:// link, or a DOI.");
      return;
    }
    if (!title) {
      setError("Enter the paper title.");
      return;
    }
    add([
      {
        title,
        id: "manual-" + crypto.randomUUID(),
        authors: [],
        year: null,
        doi: url.startsWith("https://doi.org/") ? url : null,
        url,
        abstract: null,
        source: "User supplied",
        venue: null,
        openAccessUrl: null,
        citedByCount: null,
        isOpenAccess: false,
        type: null,
      },
    ]);
  }
  return (
    <>
      <details className="external">
        <summary>Enter a paper by URL or DOI</summary>
        <form onSubmit={manual} className="row">
          <input
            aria-label="Publication title"
            name="title"
            required
            placeholder="Publication title"
            maxLength={500}
          />
          <input
            aria-label="URL or DOI"
            name="link"
            required
            placeholder="URL or DOI"
            maxLength={2000}
          />
          <button className="secondary-button" disabled={disabled}>
            Add my paper
          </button>
        </form>
        <small>
          These details come from you. GapForge won’t infer citations from them.
        </small>
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="tray">
        <strong>Paper tray</strong> ·{" "}
        <Link href="/research/new" target="_blank" rel="noopener noreferrer">
          Find papers ↗
        </Link>
        {!papers.length && (
          <p>
            Choose “Save for map” in literature results to collect papers here.
          </p>
        )}
        {papers.map((n) => {
          const exists = nodes.some(
            (p) => n.id === p.id || paperLink(p) === paperLink(n),
          );
          return (
            <div className="row candidate" key={n.id}>
              <div>
                {n.title}
                <small>
                  {n.source} · {n.year}
                </small>
              </div>
              <button
                className="secondary-button"
                disabled={disabled || exists}
                onClick={() => add([n])}
              >
                {exists ? "Added" : "Add to map"}
              </button>
              <button
                className="text-button"
                onClick={() => {
                  try {
                    const next = list().filter((p) => p.id !== n.id);
                    store(next);
                    setPapers(next);
                  } catch {
                    setError("Could not remove paper.");
                  }
                }}
              >
                Remove from tray
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
