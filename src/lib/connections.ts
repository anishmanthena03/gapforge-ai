import type { CitationNode } from "./citation-map.mjs";
export type Note = { source: string; target: string; label: string };
export function samePair(a: Note, b: Note) {
  return (
    (a.source === b.source && a.target === b.target) ||
    (a.source === b.target && a.target === b.source)
  );
}
export function paperLink(n: CitationNode) {
  try {
    const u = new URL(n.url || "");
    if (["http:", "https:"].includes(u.protocol)) return u.href;
  } catch {}
  return /^W\d+$/.test(n.id) ? "https://openalex.org/" + n.id : "";
}
export function bend(a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy) || 1;
  const depth = Math.min(82, len * 0.36);
  const x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2;
  return {
    path:
      "M " +
      a.x +
      " " +
      a.y +
      " Q " +
      (x - (dy * depth) / len) +
      " " +
      (y + (dx * depth) / len) +
      " " +
      b.x +
      " " +
      b.y,
    x: x - (dy * depth) / len / 2,
    y: y + (dx * depth) / len / 2,
  };
}
