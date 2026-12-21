"use client";
import { Save } from "./projects";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { ArrowRight, Copy, Download, ScanSearch } from "lucide-react";
import type { challenge } from "@/lib/challenge.mjs";
type Report = Awaited<ReturnType<typeof challenge>>;
type Study = Report["ranked"][number];
const fields = {
  field: "Research field",
  hypothesis: "Hypothesis",
  methodology: "Proposed methodology",
  contribution: "Expected contribution",
};
function details(p: Study) {
  return {
    "Matched terms": p.relevance,
    "Contribution challenge": p.challenge,
    "Method excerpt": p.method,
    "Finding excerpt": p.finding,
    "Caveat excerpt": p.limitation,
    "Possible distinction": p.gap,
    Abstract: p.abstract || "Unavailable · title only",
  };
}
function sections(r: Report) {
  const top = r.ranked
    .filter((p) => (p.abstract?.length ?? 0) >= 100)
    .slice(0, 3);
  return {
    "Strongest Challenges": top.map((p) => ({
      p,
      text:
        p.challenge +
        " " +
        (p.limitation.startsWith("Unclear from")
          ? ""
          : "Abstract excerpt — " + p.limitation),
    })),
    "Remaining Research Gaps": top.map((p) => ({ p, text: p.gap })),
  };
}
function safe(s: string) {
  return String(s)
    .replace(/\s+/g, " ")
    .replace(/[\\[\]()*_<>#!~|&\x60]/g, "\\$&");
}
function markdown(r: Report) {
  const lines = [
    "# Challenge My Idea",
    safe(r.idea),
    "## Research Verdict",
    r.verdict,
    r.summary,
    ...r.warnings,
  ];
  for (const [title, items] of Object.entries(sections(r))) {
    lines.push("## " + title);
    if (!items.length) lines.push("Insufficient abstract evidence.");
    for (const { p, text } of items)
      lines.push(safe(text) + " [" + safe(p.title) + "](" + p.id + ")");
  }
  lines.push("## Related Research");
  for (const p of r.ranked)
    lines.push(
      "### [" + safe(p.title) + "](" + p.id + ")",
      safe(p.authors) + " · " + p.year + " · " + p.score + "% term overlap",
      ...Object.entries(details(p)).map(
        ([k, v]) => "**" + k + "** — " + safe(v),
      ),
    );
  return [
    ...lines,
    "## Improved Research Idea",
    safe(r.question),
    "## Experimental Roadmap",
    ...Object.entries(r.roadmap).map(([k, v]) => "**" + k + "** — " + safe(v)),
  ].join("\n\n");
}
function Rows({ items }: { items: Record<string, string> }) {
  return (
    <dl>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Results({ r }: { r: Report }) {
  const [status, setStatus] = useState("");
  const md = markdown(r);
  return (
    <article className="results">
      <div className="tools">
        <button
          className="secondary-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(md);
              setStatus("Copied");
            } catch {
              setStatus("Clipboard blocked. Download Markdown instead.");
            }
          }}
        >
          <Copy size={15} />
          Copy report
        </button>
        <a
          className="secondary-button"
          href={"data:text/markdown;charset=utf-8," + encodeURIComponent(md)}
          download="gapforge-review.md"
        >
          <Download size={15} />
          Export Markdown
        </a>
        <span role="status">{status}</span>
      </div>
      <section className="verdict">
        <h2 className="eyebrow">Research Verdict</h2>
        <strong>{r.verdict}</strong>
        <p>{r.idea}</p>
        {r.summary}
        {r.warnings.map((w) => (
          <p key={w} role="alert">
            {w}
          </p>
        ))}
      </section>
      {Object.entries(sections(r)).map(([title, items]) => (
        <section key={title}>
          <h2>{title}</h2>
          {items.length
            ? items.map(({ p, text }) => (
                <p key={p.id}>
                  {text}{" "}
                  <a href={p.id} target="_blank" rel="noreferrer">
                    {p.title} ↗
                  </a>
                </p>
              ))
            : "Insufficient abstract evidence. Refine the question or check provider access."}
        </section>
      ))}
      <section>
        <h2>Related Research</h2>
        <p>
          Bars show the share of idea terms found in each record. Excerpts are
          selected by keywords and need verification.
        </p>
        {!r.ranked.length && "No matching records."}
        {r.ranked.map((p) => (
          <details key={p.id}>
            <summary>
              {p.title}
              <small>
                {p.authors} · {p.year} ·{" "}
                {p.abstract ? "Abstract" : "Title only"}
              </small>
              <span className="meter">
                <progress aria-label="Term overlap" value={p.score} max="100" />
                {p.score}%
              </span>
            </summary>
            <a href={p.id} target="_blank" rel="noreferrer">
              Open source record ↗
            </a>
            <Rows items={details(p)} />
          </details>
        ))}
      </section>
      <section>
        <h2>Improved Research Idea</h2>
        {r.question}
      </section>
      <section>
        <h2>Experimental Roadmap</h2>
        <p>Suggested design for review. Confirm suitability before starting.</p>
        <Rows items={r.roadmap} />
      </section>
    </article>
  );
}
export function ChallengeForm() {
  const idea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (idea.current)
      idea.current.value = new URLSearchParams(location.search).get("q") || "";
  }, []);
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setReport(undefined);
    const payload = JSON.stringify(
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    setBusy(true);
    try {
      const res = await fetch("/api/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: AbortSignal.timeout(45000),
      });
      if (!res.headers.get("content-type")?.includes("application/json")) {
        setError(
          "Review API unavailable on this host. Open the Next.js server version of GapForge.",
        );
        return;
      }
      const data = await res.json();
      if (res.ok) setReport(data);
      else setError(data.error || "Please retry.");
    } catch {
      setError("The review could not finish. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        className="research-form"
        onSubmit={submit}
        onChange={() => setReport(undefined)}
      >
        <fieldset
          disabled={busy}
          style={{ border: 0, minWidth: 0, padding: 0, margin: 0 }}
        >
          <label>
            Proposed research idea <span>Required</span>
            <textarea
              required
              minLength={3}
              maxLength={1000}
              name="idea"
              ref={idea}
              rows={4}
              placeholder="Can persona vectors detect sycophancy across multi-turn LLM conversations?"
            />
          </label>
          <div className="options">
            {Object.entries(fields).map(([name, label]) => (
              <label key={name}>
                {label} <span>Optional</span>
                <input name={name} maxLength={1000} />
              </label>
            ))}
          </div>
          <div className="form-actions">
            <small>
              <ScanSearch size={16} /> Search uses OpenAlex with Crossref as
              backup. Review uses titles and abstracts only.
            </small>
            <button disabled={busy} className="primary-button">
              Challenge My Idea <ArrowRight size={16} />
            </button>
          </div>
        </fieldset>
      </form>
      <Save question={() => idea.current?.value || ""} />
      <div role="status">
        {busy && (
          <p>
            <progress aria-label="Review in progress" /> Searching literature
            and reviewing records…
          </p>
        )}
      </div>
      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}
      {report && <Results r={report} />}
    </>
  );
}
