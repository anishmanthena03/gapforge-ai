"use client";
import { Save, findMap } from "./projects";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Focus,
  GitBranch,
  LoaderCircle,
  Maximize,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";

import type {
  CitationEdge,
  CitationGraph,
  CitationNode,
} from "@/lib/citation-map.mjs";
type ResponseGraph = CitationGraph & {
  query: string;
  primaryIds: string[];
  sampled: boolean;
};
type Position = { x: number; y: number };
const WIDTH = 1000,
  HEIGHT = 620;
function placement(
  nodes: CitationNode[],
  primaryIds: string[],
): Map<string, Position> {
  const positions = new Map<string, Position>();
  const center = nodes.find((n) => primaryIds.includes(n.id)) || nodes[0];
  if (center) positions.set(center.id, { x: 500, y: 310 });
  const others = nodes.filter((n) => n !== center);
  others.forEach((n, i) => {
    const a = (2 * Math.PI * i) / others.length - Math.PI / 2;
    positions.set(n.id, {
      x: 500 + Math.cos(a) * 341,
      y: 310 + Math.sin(a) * 211,
    });
  });
  return positions;
}
function connect(nodes: CitationNode[]): CitationEdge[] {
  const ids = new Set(nodes.map((n) => n.id));
  return nodes.flatMap((n) =>
    [...new Set(n.references)]
      .filter((id) => ids.has(id) && id !== n.id)
      .map((target) => ({
        id: n.id + "->" + target,
        source: n.id,
        target,
        type: "citation" as const,
        provider: "OpenAlex" as const,
      })),
  );
}
function shortTitle(title: string) {
  return title.length > 22 ? title.slice(0, 20).trimEnd() + "…" : title;
}
export function PaperMap() {
  const params = useSearchParams();
  const saved = params.get("saved");
  const initial = params.get("q") ?? "";
  const [query, setQuery] = useState(initial);
  const [graph, setGraph] = useState<ResponseGraph | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<CitationEdge | null>(null);
  const [busy, setBusy] = useState(false),
    [expanding, setExpanding] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState(""),
    [year, setYear] = useState("all");
  const [picker, setPicker] = useState(false);
  const [term, setTerm] = useState("");
  const [choices, setChoices] = useState<CitationNode[]>([]);
  const [pending, setPending] = useState(false);
  const [history, setHistory] = useState<
    { graph: ResponseGraph; id: string; coords: Record<string, Position> }[]
  >([]);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [dragNode, setDragNode] = useState<string | null>(null);
  const [customPositions, setCustomPositions] = useState<
    Record<string, Position>
  >({});
  const active = useRef<AbortController | null>(null);
  const pointer = useRef<{
    x: number;
    y: number;
    originX: number;
    originY: number;
  } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const load = useCallback(async (q: string) => {
    if (q.trim().length < 3) {
      setError("Enter a research topic with at least 3 characters.");
      return;
    }
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setGraph(null);
    setPicker(false);
    setChoices([]);
    setSelected(null);
    setSelectedEdge(null);
    setHistory([]);
    setFilter("");
    setYear("all");
    setCustomPositions({});
    setCamera({ x: 0, y: 0, zoom: 1 });
    try {
      const res = await fetch(
        "/api/map?q=" + encodeURIComponent(q.trim()) + "&count=10&mode=network",
        { signal: controller.signal },
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Unable to build citation network.");
      if (!data.nodes.length)
        throw Error("No papers found. Try a broader topic.");
      setGraph(data);
      setSelected(data.nodes[0]?.id ?? null);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "Unable to load map.");
    } finally {
      if (active.current === controller) {
        setBusy(false);
        active.current = null;
      }
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (saved) {
        try {
          const snapshot = findMap(saved);
          if (!snapshot) throw Error();
          setQuery(snapshot.query);
          setGraph(snapshot);
          setCustomPositions(snapshot.positions);
          setSelected(snapshot.nodes[0]?.id ?? null);
        } catch {
          setError("This saved map is unavailable in this browser.");
        }
        return;
      }
      if (initial.trim().length >= 3) void load(initial);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      active.current?.abort();
    };
  }, [initial, load, saved]);
  const expand = async (id: string) => {
    if (!graph || expanding) return;
    setExpanding(true);
    setError("");
    try {
      const response = await fetch(
        "/api/map/expand?id=" +
          encodeURIComponent(id) +
          "&exclude=" +
          graph.nodes.map((n) => n.id).join(","),
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error || "Unable to expand references.");
      if (!body.edges.length) {
        setError("No additional references available for this paper.");
        return;
      }
      add(body.nodes, id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to expand references.");
    } finally {
      setExpanding(false);
    }
  };
  function showGraph(next: ResponseGraph, id: string) {
    setGraph(next);
    setSelected(id);
    setSelectedEdge(null);
    setCustomPositions({});
    setCamera({ x: 0, y: 0, zoom: 1 });
    setFilter("");
    setYear("all");
    setError("");
  }
  const basePositions = useMemo(
    () =>
      graph
        ? placement(graph.nodes, graph.primaryIds)
        : new Map<string, Position>(),
    [graph],
  );
  const positions = useMemo(
    () => new Map([...basePositions, ...Object.entries(customPositions)]),
    [basePositions, customPositions],
  );
  const filtered = useMemo(() => {
    if (!graph)
      return { nodes: [] as CitationNode[], edges: [] as CitationEdge[] };
    const text = filter.toLowerCase().trim();
    const nodes = graph.nodes.filter(
      (n) =>
        (!text ||
          (n.title + " " + n.authors.join(" ")).toLowerCase().includes(text)) &&
        (year === "all" || String(n.year) === year),
    );
    const ids = new Set(nodes.map((n) => n.id));
    const edges = graph.edges.filter(
      (e) => ids.has(e.source) && ids.has(e.target),
    );
    return { nodes, edges };
  }, [graph, filter, year]);
  const years = useMemo(
    () =>
      [
        ...new Set(
          (graph?.nodes ?? [])
            .map((n) => n.year)
            .filter((n): n is number => typeof n === "number"),
        ),
      ].sort((a, b) => b - a),
    [graph],
  );
  const primary = new Set(graph?.primaryIds ?? []);
  const activeNode = graph?.nodes.find((n) => n.id === selected);
  const nodeById = new Map(graph?.nodes.map((n) => [n.id, n]) ?? []);
  const connections =
    graph?.edges.filter((e) => e.source === selected || e.target === selected)
      .length ?? 0;
  const setZoom = (z: number) =>
    setCamera((c) => ({ ...c, zoom: Math.max(0.5, Math.min(2.5, z)) }));
  function startPan(e: React.PointerEvent<SVGSVGElement>) {
    if (e.target !== e.currentTarget) return;
    pointer.current = {
      x: e.clientX,
      y: e.clientY,
      originX: camera.x,
      originY: camera.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function movePan(e: React.PointerEvent<SVGSVGElement>) {
    if (!pointer.current) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    const dx = (e.clientX - pointer.current.x) / scale;
    const dy = (e.clientY - pointer.current.y) / scale;
    const { originX, originY } = pointer.current;
    setCamera((c) => ({ ...c, x: originX + dx, y: originY + dy }));
  }
  function endPan() {
    pointer.current = null;
  }
  function moveNode(e: React.PointerEvent<SVGGElement>, id: string) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    const x = (e.clientX - rect.left - rect.width / 2) / scale + WIDTH / 2;
    const y = (e.clientY - rect.top - rect.height / 2) / scale + HEIGHT / 2;
    setCustomPositions((p) => ({
      ...p,
      [id]: {
        x: (x - camera.x - WIDTH / 2) / camera.zoom + WIDTH / 2,
        y: (y - camera.y - HEIGHT / 2) / camera.zoom + HEIGHT / 2,
      },
    }));
  }
  function checkpoint() {
    if (graph)
      setHistory((prev) => [
        ...prev.slice(-19),
        {
          graph,
          id: selected || graph.nodes[0]?.id || "",
          coords: Object.fromEntries(positions),
        },
      ]);
  }
  function add(incoming: CitationNode[], focus?: string) {
    if (!graph) return;
    const fresh = incoming.filter((n) => !nodeById.has(n.id));
    if (!fresh.length) {
      setError("Those papers are already on your map.");
      return;
    }
    checkpoint();
    const coords = Object.fromEntries(positions);
    for (const n of fresh) {
      const spots = [];
      for (let y = 100; y <= 540; y += 85)
        for (let x = 135; x <= 890; x += 90) spots.push({ x, y });
      const gap = (p: Position) =>
        Math.min(
          ...Object.values(coords).map((q) =>
            Math.hypot((p.x - q.x) / 2, p.y - q.y),
          ),
        );
      coords[n.id] = spots.sort((a, b) => gap(b) - gap(a))[0];
    }
    const nodes = [...graph.nodes, ...fresh];
    showGraph({ ...graph, nodes, edges: connect(nodes) }, focus || fresh[0].id);
    setCustomPositions(coords);
    setPicker(false);
  }
  function remove(id: string) {
    if (!graph) return;
    checkpoint();
    const nodes = graph.nodes.filter((n) => n.id !== id);
    const primaryIds = graph.primaryIds.filter((t) => t !== id);
    setGraph({
      ...graph,
      nodes,
      primaryIds: primaryIds.length
        ? primaryIds
        : nodes.slice(0, 1).map((n) => n.id),
      edges: connect(nodes),
    });
    setCustomPositions(
      Object.fromEntries(nodes.map((n) => [n.id, positions.get(n.id)!])),
    );
    setSelected(nodes[0]?.id ?? null);
    setSelectedEdge(null);
    setFilter("");
    setYear("all");
    setError("");
    if (!nodes.length) setPicker(true);
  }
  async function find(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    setChoices([]);
    try {
      const res = await fetch(
        "/api/map?mode=pick&count=10&q=" + encodeURIComponent(term),
      );
      const result = await res.json();
      if (!res.ok || !result.nodes.length)
        throw Error(result.error || "No matches. Try another title.");
      setChoices(result.nodes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to find papers.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="map-page">
      <form
        className="map-search"
        onSubmit={(e) => {
          e.preventDefault();
          void load(query);
        }}
      >
        <label htmlFor="map-query">Research topic</label>
        <div className="map-search-row">
          <Search size={18} />
          <input
            id="map-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search academic literature to map its citations"
            maxLength={300}
          />
          <button
            className="primary-button"
            disabled={busy || expanding}
            type="submit"
          >
            {busy ? (
              <>
                <LoaderCircle size={16} className="spin" /> Searching
              </>
            ) : (
              <>
                Build map <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </form>
      {error && (
        <div className="map-error" role="alert">
          <span>{error}</span>
          <button aria-label="Dismiss error" onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}
      {!graph && !busy && (
        <div className="map-empty">
          <GitBranch size={34} />
          <h2>Explore how publications are connected</h2>
          <p>
            Search a topic to see verified citation links between relevant
            papers. Select a paper to open it in a new tab or explore up to
            three references.
          </p>
          <button
            className="secondary-button"
            onClick={() => {
              const q = "robot imitation learning";
              setQuery(q);
              void load(q);
            }}
          >
            Try an example search <ArrowRight size={15} />
          </button>
        </div>
      )}
      {busy && (
        <div className="map-empty" role="status">
          <LoaderCircle className="spin" size={30} />
          <h2>Building the citation network</h2>
          <p>
            Searching real publications and retrieving a limited set of
            references from OpenAlex.
          </p>
        </div>
      )}
      {graph && (
        <>
          <div className="row map-edit">
            <button
              className="primary-button"
              disabled={expanding}
              onClick={() => setPicker(!picker)}
            >
              {picker ? "Close search" : "+ Add paper"}
            </button>
            {!!graph.nodes.length && (
              <Save
                map={{ ...graph, positions: Object.fromEntries(positions) }}
              />
            )}
            <span>
              Drag papers to arrange them. Arrows show verified citations.
            </span>
          </div>
          {picker && (
            <section className="pick">
              <form className="row" onSubmit={find}>
                <input
                  aria-label="Paper title"
                  placeholder="Find a paper by title or keywords"
                  value={term}
                  required
                  minLength={3}
                  maxLength={300}
                  onChange={(e) => setTerm(e.target.value)}
                />
                <button className="secondary-button" disabled={pending}>
                  {pending ? "Searching…" : "Find papers"}
                </button>
              </form>
              {choices.map((n) => (
                <div className="row candidate" key={n.id}>
                  <div>
                    {n.title}
                    <small>
                      {n.year} · {n.authors.slice(0, 2).join(", ")}
                    </small>
                  </div>
                  <button
                    className="secondary-button"
                    disabled={expanding || nodeById.has(n.id)}
                    onClick={() => add([n])}
                  >
                    {nodeById.has(n.id) ? "Added" : "Add to map"}
                  </button>
                </div>
              ))}
            </section>
          )}
          <div className="map-toolbar">
            <div className="map-summary">
              {history.length > 0 && (
                <button
                  className="secondary-button"
                  disabled={expanding}
                  onClick={() => {
                    const last = history[history.length - 1];
                    showGraph(last.graph, last.id);
                    setCustomPositions(last.coords);
                    setHistory(history.slice(0, -1));
                  }}
                >
                  ↶ Undo edit
                </button>
              )}
              <span>
                <strong>{graph.nodes.length}</strong> papers
              </span>
              <span>
                <strong>{graph.edges.length}</strong> verified citation links
              </span>
              <span className="map-sample">OpenAlex</span>
            </div>
            <div className="map-filter">
              <label className="map-filter-field">
                <Search size={15} />
                <input
                  aria-label="Filter paper titles or authors"
                  placeholder="Find a paper"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </label>
              <select
                aria-label="Filter publication year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="all">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="map-layout">
            <section
              className="map-panel"
              aria-label="Interactive citation map"
            >
              <div className="map-canvas-controls">
                <button
                  onClick={() => setZoom(camera.zoom + 0.2)}
                  aria-label="Zoom in"
                >
                  <Plus size={17} />
                </button>
                <button
                  onClick={() => setZoom(camera.zoom - 0.2)}
                  aria-label="Zoom out"
                >
                  <Minus size={17} />
                </button>
                <button
                  onClick={() => {
                    setCamera({ x: 0, y: 0, zoom: 1 });
                    setCustomPositions({});
                  }}
                  aria-label="Reset map view"
                >
                  <Maximize size={17} />
                </button>
                <button
                  onClick={() => {
                    if (selected)
                      setFilter(nodeById.get(selected)?.title ?? "");
                  }}
                  aria-label="Focus selected paper"
                >
                  <Focus size={17} />
                </button>
              </div>
              <svg
                ref={svgRef}
                className="map-svg"
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                role="group"
                aria-label={`Citation network showing ${filtered.nodes.length} papers and ${filtered.edges.length} verified references`}
                onPointerDown={startPan}
                onPointerMove={movePan}
                onPointerUp={endPan}
                onPointerCancel={endPan}
              >
                <defs>
                  <marker
                    id="citation-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" className="map-arrow" />
                  </marker>
                </defs>
                <g
                  transform={`translate(${camera.x} ${camera.y}) translate(${WIDTH / 2} ${HEIGHT / 2}) scale(${camera.zoom}) translate(${-WIDTH / 2} ${-HEIGHT / 2})`}
                >
                  {filtered.edges.map((e) => {
                    const a = positions.get(e.source),
                      b = positions.get(e.target);
                    if (!a || !b) return null;
                    return (
                      <line
                        key={e.id}
                        className={`map-edge ${selectedEdge?.id === e.id ? "selected" : ""}`}
                        x1={a.x}
                        y1={a.y}
                        x2={
                          b.x -
                          (primary.has(e.target) ? 33 : 24) *
                            Math.cos(Math.atan2(b.y - a.y, b.x - a.x))
                        }
                        y2={
                          b.y -
                          (primary.has(e.target) ? 33 : 24) *
                            Math.sin(Math.atan2(b.y - a.y, b.x - a.x))
                        }
                        markerEnd="url(#citation-arrow)"
                        onClick={() => {
                          setSelectedEdge(e);
                          setSelected(null);
                        }}
                      >
                        <title>
                          {nodeById.get(e.source)?.title} cites{" "}
                          {nodeById.get(e.target)?.title}
                        </title>
                      </line>
                    );
                  })}
                  {filtered.nodes.map((n) => {
                    const p = positions.get(n.id);
                    if (!p) return null;
                    const isPrimary = primary.has(n.id);
                    return (
                      <g
                        key={n.id}
                        className={`map-node ${isPrimary ? "primary" : ""} ${n.id === selected ? "selected" : ""}`}
                        transform={`translate(${p.x} ${p.y})`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Select paper: ${n.title}`}
                        onClick={() => {
                          setSelected(n.id);
                          setSelectedEdge(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelected(n.id);
                            setSelectedEdge(null);
                          }
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragNode(n.id);
                          e.currentTarget.setPointerCapture(e.pointerId);
                        }}
                        onPointerMove={(e) => {
                          if (dragNode === n.id) moveNode(e, n.id);
                        }}
                        onPointerUp={() => setDragNode(null)}
                        onPointerCancel={() => setDragNode(null)}
                      >
                        <circle r={isPrimary ? 29 : 20} />
                        <text
                          textAnchor="middle"
                          y={-41}
                          className="map-node-label"
                        >
                          <tspan className="long-label">
                            {shortTitle(n.title)}
                          </tspan>
                          <tspan className="short-label">
                            {n.title.length > 14
                              ? n.title.slice(0, 13) + "…"
                              : n.title}
                          </tspan>
                        </text>
                        <title>{n.title}</title>
                      </g>
                    );
                  })}
                </g>
              </svg>
              {filtered.nodes.length === 0 && (
                <div className="map-no-matches">
                  No papers match these filters.
                </div>
              )}
              {activeNode && filtered.nodes.includes(activeNode) && (
                <a
                  className="map-open primary-button"
                  href={
                    activeNode.url || "https://openalex.org/" + activeNode.id
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  title={activeNode.title}
                >
                  Open paper <ArrowUpRight size={16} />
                </a>
              )}
              <div className="map-legend">
                <span>
                  <i className="legend-primary" /> Seed paper
                </span>
                <span>
                  <i className="legend-reference" /> Other papers
                </span>
                <span>→ cites</span>
              </div>
            </section>
            <aside className="map-detail">
              {selectedEdge ? (
                <>
                  <div className="detail-heading">Citation relationship</div>
                  <h3>Verified citation</h3>
                  <p>
                    <strong>{nodeById.get(selectedEdge.source)?.title}</strong>{" "}
                    references{" "}
                    <strong>{nodeById.get(selectedEdge.target)?.title}</strong>.
                  </p>
                  <p>
                    This connection comes from the OpenAlex{" "}
                    <code>referenced_works</code> metadata. A citation does not
                    imply agreement.
                  </p>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setSelected(selectedEdge.source);
                      setSelectedEdge(null);
                    }}
                  >
                    View citing paper
                  </button>
                </>
              ) : activeNode ? (
                <>
                  <div className="detail-heading">PUBLICATION DETAILS</div>
                  <h3>{activeNode.title}</h3>
                  <a
                    className="text-button"
                    href={
                      activeNode.url || "https://openalex.org/" + activeNode.id
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open paper in new tab <ArrowUpRight size={15} />
                  </a>
                  <div className="detail-actions">
                    <button
                      disabled={expanding}
                      className="primary-button"
                      onClick={() => void expand(activeNode.id)}
                    >
                      {expanding ? (
                        <LoaderCircle size={15} className="spin" />
                      ) : (
                        <Plus size={15} />
                      )}{" "}
                      Add references
                    </button>
                  </div>
                  <button
                    disabled={expanding}
                    className="remove-node"
                    onClick={() => remove(activeNode.id)}
                  >
                    Remove from map
                  </button>
                  <p className="detail-authors">
                    {activeNode.authors.length
                      ? activeNode.authors.join(", ")
                      : "Authors unavailable"}
                  </p>
                  <dl className="detail-facts">
                    <div>
                      <dt>Year</dt>
                      <dd>{activeNode.year ?? "Unavailable"}</dd>
                    </div>
                    <div>
                      <dt>Venue</dt>
                      <dd>{activeNode.venue ?? "Not listed"}</dd>
                    </div>
                    <div>
                      <dt>Citations</dt>
                      <dd>{activeNode.citedByCount ?? "Unavailable"}</dd>
                    </div>
                    <div>
                      <dt>Connections in map</dt>
                      <dd>{connections}</dd>
                    </div>
                  </dl>
                  <h4>Abstract</h4>
                  <p className="detail-abstract">
                    {activeNode.abstract ??
                      "No abstract available from OpenAlex."}
                  </p>
                  <p className="detail-caution">
                    The graph contains a limited sample of references. Missing
                    links do not establish that two papers are unrelated.
                  </p>
                </>
              ) : (
                <>
                  <div className="detail-heading">PAPER DETAILS</div>
                  <BookOpen size={27} />
                  <p>
                    Select a paper node or citation arrow to inspect its source
                    information.
                  </p>
                </>
              )}
            </aside>
          </div>
          <p className="map-footnote">
            Citation arrows represent OpenAlex reference metadata only. Topic
            membership and node proximity do not establish a citation or
            conceptual relationship. The network is sampled to limit API
            requests. More citations may exist than are shown.
          </p>
        </>
      )}
    </div>
  );
}
