import {
  buildOpenAlexUrl,
  normalizePaper,
  validateSearch,
} from "./openalex.mjs";

/** Only OpenAlex W identifiers are allowed in graph operations. */
export function workId(input) {
  if (typeof input !== "string") return null;
  const match = input.match(/^(?:https:\/\/openalex\.org\/)?(W[1-9][0-9]*)$/);
  return match ? match[1] : null;
}

/** Citation direction: source paper (citing) -> target paper (referenced). */
export function buildCitationGraph(works) {
  const nodes = [];
  const sources = new Map();
  for (const work of works) {
    const id = workId(work?.id);
    const paper = normalizePaper(work);
    if (!id || !paper || sources.has(id)) continue;
    sources.set(id, work);
    nodes.push({
      ...paper,
      id,
      references: Array.isArray(work.referenced_works)
        ? work.referenced_works.map(workId).filter(Boolean)
        : [],
    });
  }
  const edges = [];
  const unique = new Set();
  for (const [sourceId, work] of sources) {
    if (!Array.isArray(work.referenced_works)) continue;
    for (const reference of work.referenced_works) {
      const targetId = workId(reference);
      const key = `${sourceId}->${targetId}`;
      if (
        !targetId ||
        targetId === sourceId ||
        !sources.has(targetId) ||
        unique.has(key)
      )
        continue;
      unique.add(key);
      edges.push({
        id: key,
        source: sourceId,
        target: targetId,
        type: "citation",
        provider: "OpenAlex",
      });
    }
  }
  return { nodes, edges };
}

function apiUrlForId(id, apiKey = "") {
  const url = new URL(`https://api.openalex.org/works/${id}`);
  if (apiKey) url.searchParams.set("api_key", apiKey);
  return url;
}
async function requestJson(url, fetchImpl, signal) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 429)
      throw new Error("OpenAlex rate limit reached. Try again later.");
    if (response.status === 401 || response.status === 403)
      throw new Error(
        "OpenAlex requires valid API access. Configure OPENALEX_API_KEY.",
      );
    throw new Error(`OpenAlex request failed (HTTP ${response.status}).`);
  }
  return response.json();
}
async function fetchReferences(
  works,
  { apiKey, fetchImpl, signal, exclude = [], maxExtra = 10 },
) {
  const existing = new Set(works.map((w) => workId(w?.id)).filter(Boolean));
  for (const id of exclude) existing.add(workId(id));
  const wanted = [];
  // Cap lookups to limit cost and API load. The citation neighborhood is a sample, not exhaustive.
  for (let index = 0; index < 12 + exclude.length; index++) {
    for (const work of works.slice(0, 5)) {
      if (!Array.isArray(work?.referenced_works)) continue;
      const raw = work.referenced_works[index];
      const id = workId(raw);
      if (!id || existing.has(id) || wanted.includes(id)) continue;
      wanted.push(id);
      if (wanted.length >= maxExtra) break;
    }
    if (wanted.length >= maxExtra) break;
  }
  const responses = await Promise.allSettled(
    wanted.map((id) => requestJson(apiUrlForId(id, apiKey), fetchImpl, signal)),
  );
  return responses
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value)
    .filter((w) => workId(w?.id) && w?.title);
}

export async function searchCitationMap({
  query,
  count = 3,
  mode = "sample",
  apiKey = "",
  fetchImpl = fetch,
}) {
  const error = validateSearch(query, null, null, count);
  if (error) throw new Error(error);
  const url = buildOpenAlexUrl({
    query,
    yearFrom: null,
    yearTo: null,
    count,
    apiKey,
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const data = await requestJson(url, fetchImpl, controller.signal);
    if (!Array.isArray(data?.results))
      throw new Error("OpenAlex returned unexpected search data.");
    const results = data.results.filter((w) => workId(w?.id) && w?.title);
    const primary =
      mode === "network"
        ? [
            results.find((w) => w.referenced_works?.length >= 3) || results[0],
          ].filter(Boolean)
        : results;
    const additions =
      mode === "pick"
        ? []
        : await fetchReferences(primary, {
            apiKey,
            fetchImpl,
            signal: controller.signal,
            maxExtra: mode === "network" ? 5 : 3,
          });
    return {
      ...buildCitationGraph([...primary, ...additions]),
      query,
      primaryIds: primary.map((w) => workId(w.id)),
      sampled: true,
    };
  } catch (error) {
    if (error?.name === "AbortError")
      throw new Error("Citation map request timed out.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function expandCitationMap({
  id,
  exclude = [],
  apiKey = "",
  fetchImpl = fetch,
}) {
  const valid = workId(id);
  if (!valid) throw new Error("Invalid OpenAlex work ID.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  try {
    const work = await requestJson(
      apiUrlForId(valid, apiKey),
      fetchImpl,
      controller.signal,
    );
    if (workId(work?.id) !== valid || !work?.title)
      throw new Error("Publication not found.");
    const additions = await fetchReferences([work], {
      apiKey,
      fetchImpl,
      signal: controller.signal,
      maxExtra: 3,
      exclude,
    });
    return {
      ...buildCitationGraph([work, ...additions]),
      expandedId: valid,
      sampled: true,
    };
  } catch (error) {
    if (error?.name === "AbortError")
      throw new Error("Reference expansion timed out.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function mergeCitationGraphs(first, second) {
  const nodes = new Map();
  for (const n of [...first.nodes, ...second.nodes]) nodes.set(n.id, n);
  const edges = new Map();
  for (const e of [...first.edges, ...second.edges]) edges.set(e.id, e);
  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}
