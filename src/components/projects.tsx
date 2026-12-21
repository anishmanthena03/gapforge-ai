"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  FolderPlus,
  Folder,
  Bookmark,
  Network,
  MessageCircle,
  Share2,
  Download,
  Mail,
  Copy,
  X,
} from "lucide-react";
import { type Note, bend, paperLink } from "@/lib/connections";
import type { CitationGraph } from "@/lib/citation-map.mjs";
export type Snapshot = CitationGraph & {
  notes?: Note[];
  query: string;
  primaryIds: string[];
  sampled: boolean;
  positions: Record<string, { x: number; y: number }>;
};
type Item = { id: string; name: string; map?: Snapshot; question?: string };
type Project = { id: string; name: string; items: Item[] };
const key = "gapforge.projects.v1";
function read(): Project[] {
  return JSON.parse(localStorage.getItem(key) || "[]");
}
export function findMap(id: string) {
  return read()
    .flatMap((p) => p.items)
    .find((i) => i.id === id)?.map;
}
function write(data: Project[]) {
  localStorage.setItem(key, JSON.stringify(data));
}
function create(name: string): Project {
  return { id: crypto.randomUUID(), name: name.trim(), items: [] };
}
const storageError =
  "Unable to access project storage. Check browser permissions and free space.";
export function Save({
  map,
  question,
}: {
  map?: Snapshot;
  question?: () => string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  function open() {
    setError("");
    setSaved("");
    try {
      const all = read();
      setProjects(all);
      setId(all[0]?.id || "");
      setName("");
      setTitle(map?.query || question?.().trim() || "");
      ref.current?.showModal();
    } catch {
      setError(storageError);
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const all = read();
      const target = id ? all.find((p) => p.id === id) : create(name);
      if (!target?.name || !title.trim()) {
        setError("Enter a project name and an item to save.");
        return;
      }
      if (!id) all.push(target);
      target.items.unshift({
        id: crypto.randomUUID(),
        name: title.trim(),
        map,
        question: map ? undefined : title.trim(),
      });
      write(all);
      setSaved(target.name);
      ref.current?.close();
    } catch {
      setError(storageError);
    }
  }
  return (
    <div className="save">
      <button type="button" className="secondary-button" onClick={open}>
        <Bookmark size={15} />
        Save {map ? "map" : "question"}
      </button>
      {saved && (
        <Link href="/projects" role="status">
          Saved to {saved} ↗
        </Link>
      )}
      {error && <span role="alert">{error}</span>}
      <dialog ref={ref} aria-label="Save to project">
        <form onSubmit={submit} className="project-form">
          <h2>Save to project</h2>
          <label>
            {map ? "Map name" : "Research question"}
            <textarea
              required
              maxLength={1000}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Project folder
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="">Create new folder</option>
            </select>
          </label>
          {!id && (
            <label>
              New folder name
              <input
                required
                maxLength={90}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button className="primary-button">Save to folder</button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => ref.current?.close()}
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
function summary(p: Project) {
  return [
    p.name,
    ...p.items.map((i) =>
      !i.map
        ? i.name
        : [
            i.name,
            i.map.query,
            ...i.map.nodes.map(
              (n, j) => j + 1 + ". " + n.title + " " + paperLink(n),
            ),
            ...(i.map.notes || []).map(
              (e) =>
                "Researcher note · " +
                [e.source, e.target]
                  .map((id) => i.map!.nodes.findIndex((n) => n.id === id) + 1)
                  .join(" ↔ ") +
                " " +
                e.label,
            ),
            ...i.map.edges.map((e) =>
              [e.source, e.target]
                .map((id) => i.map!.nodes.findIndex((n) => n.id === id) + 1)
                .join(" cites "),
            ),
          ].join("\n"),
    ),
  ].join("\n\n");
}
function escapeText(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function snapshot(p: Project) {
  const html =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
    escapeText(p.name) +
    "</title><style>body{font:16px/1.6 system-ui;color:#172344;max-width:880px;margin:5% auto;padding:20px;overflow-wrap:anywhere}a{color:#4338ca}svg{background:#f1f5fb;border-radius:20px;width:100%}h2{margin-top:40px;border-top:1px solid #ccd7ed;padding-top:20px}</style><body>GapForge AI · Project snapshot<h1>" +
    escapeText(p.name) +
    "</h1>" +
    p.items
      .map((i) => {
        const h = "<h2>" + escapeText(i.name) + "</h2>";
        const m = i.map;
        if (!m) return h;
        const xs = Object.values(m.positions).map((v) => v.x),
          ys = Object.values(m.positions).map((v) => v.y);
        const x = Math.min(...xs) - 55,
          y = Math.min(...ys) - 55;
        return (
          h +
          escapeText(m.query) +
          '<svg viewBox="' +
          [x, y, Math.max(...xs) - x + 55, Math.max(...ys) - y + 55].join(" ") +
          '">' +
          m.edges
            .map((e) => {
              const a = m.positions[e.source],
                b = m.positions[e.target];
              return (
                '<line stroke="#8595b4" stroke-width="3" x1="' +
                Number(a.x) +
                '" y1="' +
                Number(a.y) +
                '" x2="' +
                Number(b.x) +
                '" y2="' +
                Number(b.y) +
                '"/>'
              );
            })
            .join("") +
          (m.notes || [])
            .map((note) => {
              const { path, x, y } = bend(
                m.positions[note.source],
                m.positions[note.target],
              );
              return (
                '<path fill="none" stroke="#a05316" stroke-width="3" stroke-dasharray="9 5" d="' +
                path +
                '"/><text text-anchor="middle" x="' +
                x +
                '" y="' +
                (y - 8) +
                '">' +
                escapeText(note.label) +
                "</text>"
              );
            })
            .join("") +
          m.nodes
            .map(
              (n, j) =>
                '<g transform="translate(' +
                Number(m.positions[n.id].x) +
                " " +
                Number(m.positions[n.id].y) +
                ')"><circle r="23" fill="#4338ca"/><text text-anchor="middle" y="7" font-size="20" fill="white">' +
                (j + 1) +
                "</text></g>",
            )
            .join("") +
          "</svg><ol>" +
          m.nodes
            .map((n) => {
              const refs = m.edges
                .filter((e) => e.source === n.id)
                .map((e) => m.nodes.findIndex((t) => t.id === e.target) + 1);
              return (
                '<li><a href="' +
                escapeText(paperLink(n)).replaceAll('"', "&quot;") +
                '">' +
                escapeText(n.title) +
                "</a>" +
                (refs.length ? " · cites " + refs.join(", ") : "") +
                "</li>"
              );
            })
            .join("") +
          "</ol>" +
          (m.notes || [])
            .map(
              (note) =>
                "<p>Researcher note · " +
                [note.source, note.target]
                  .map((id) => m.nodes.findIndex((n) => n.id === id) + 1)
                  .join(" ↔ ") +
                " " +
                escapeText(note.label) +
                "</p>",
            )
            .join("")
        );
      })
      .join("") +
    "</body></html>";
  return new File([html], "GapForge-project.html", { type: "text/html" });
}
function Share({ project: p }: { project: Project }) {
  const [msg, setMsg] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  const body = summary(p);
  const mail =
    "mailto:?subject=" +
    encodeURIComponent(p.name) +
    "&body=" +
    encodeURIComponent(body);
  return (
    <>
      <button
        className="secondary-button"
        onClick={() => {
          setMsg("");
          ref.current?.showModal();
        }}
      >
        <Share2 size={16} />
        Share folder
      </button>
      <dialog ref={ref} aria-label="Share folder">
        <div className="project-form">
          <div className="row">
            <h2>Share {p.name}</h2>
            <button
              className="secondary-button"
              aria-label="Close"
              onClick={() => ref.current?.close()}
            >
              <X size={16} />
            </button>
          </div>
          <p>
            Share a copy of all {p.items.length} items. Download the interactive
            paper links and map layouts as an HTML file to attach to an email.
            The summary includes questions, paper links and citation lists.
          </p>
          <textarea
            readOnly
            aria-label="Sharing preview"
            rows={6}
            value={body}
          />
          <div className="row">
            <button
              className="primary-button"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(snapshot(p));
                a.download = "GapForge-project.html";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 30000);
              }}
            >
              <Download size={16} />
              Download folder
            </button>
            {mail.length < 1900 ? (
              <a className="secondary-button" href={mail}>
                <Mail size={16} />
                Email summary
              </a>
            ) : (
              <a
                className="secondary-button"
                href={"mailto:?subject=" + encodeURIComponent(p.name)}
              >
                <Mail size={16} />
                Draft email to attach file
              </a>
            )}
            <button
              className="secondary-button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(body);
                  setMsg("Copied. Paste into LinkedIn or email.");
                } catch {
                  setMsg("Select and copy the preview above.");
                }
              }}
            >
              <Copy size={16} />
              Copy summary
            </button>
          </div>
          <span role="status">{msg}</span>
        </div>
      </dialog>
    </>
  );
}
export function Projects() {
  const [all, setAll] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    function sync() {
      try {
        setAll(read());
      } catch {
        setError(storageError);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const p = all.find((a) => a.id === id) || all[0];
  function update(change: (data: Project[]) => Project[]) {
    try {
      const next = change(read());
      write(next);
      setAll(next);
      setError("");
    } catch {
      setError(storageError);
    }
  }
  return (
    <>
      <form
        className="row new-project"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const next = create(name);
          update((data) => [next, ...data]);
          setId(next.id);
          setName("");
        }}
      >
        <input
          required
          aria-label="Folder name"
          placeholder="New project name"
          maxLength={90}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary-button">
          <FolderPlus size={17} />
          Create folder
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="shelf">
        <aside>
          {all.map((a) => (
            <button
              aria-pressed={p === a}
              key={a.id}
              onClick={() => setId(a.id)}
            >
              <Folder size={18} />
              {a.name}
              <small>{a.items.length}</small>
            </button>
          ))}
        </aside>
        <section>
          {p ? (
            <>
              <div className="row">
                <h2>{p.name}</h2>
                {!!p.items.length && <Share key={p.id} project={p} />}
                <button
                  className="text-button"
                  onClick={() => {
                    if (confirm("Delete this folder and its saved items?"))
                      update((data) => data.filter((a) => a.id !== p.id));
                  }}
                >
                  Delete folder
                </button>
              </div>
              {!p.items.length && (
                <p>
                  Choose Save map or Save question in your research tools to add
                  your first item.
                </p>
              )}
              {p.items.map((i) => (
                <article key={i.id}>
                  {i.map ? <Network /> : <MessageCircle />}
                  <div>
                    <small>
                      {i.map
                        ? i.map.nodes.length + " papers · Citation map"
                        : "Research question"}
                    </small>
                    <h3>{i.name}</h3>
                    <div className="row">
                      {i.map ? (
                        <Link href={"/research/map?saved=" + i.id}>
                          Open map →
                        </Link>
                      ) : (
                        <>
                          <Link
                            href={
                              "/research/new?q=" +
                              encodeURIComponent(i.name.slice(0, 300))
                            }
                          >
                            Search literature
                          </Link>
                          <Link
                            href={
                              "/research/challenge?q=" +
                              encodeURIComponent(i.name)
                            }
                          >
                            Challenge idea
                          </Link>
                        </>
                      )}
                      <button
                        className="text-button"
                        onClick={() => {
                          if (confirm("Remove this item from the folder?"))
                            update((data) =>
                              data.map((a) =>
                                a.id !== p.id
                                  ? a
                                  : {
                                      ...a,
                                      items: a.items.filter(
                                        (b) => b.id !== i.id,
                                      ),
                                    },
                              ),
                            );
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </>
          ) : (
            <h2>Create your first project folder</h2>
          )}
          <div className="row">
            <Link href="/research/map">Build a map ↗</Link>
            <Link href="/research/new">Find papers ↗</Link>
            <Link href="/research/challenge">Challenge an idea ↗</Link>
          </div>
        </section>
      </div>
    </>
  );
}
