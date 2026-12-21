import {
  searchPapers,
  validateSearch,
  deduplicatePapers,
} from "./openalex.mjs";
function clean(text) {
  return typeof text === "string"
    ? text
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}
function normalize(item) {
  const title = clean(item?.title?.[0]);
  if (
    !title ||
    typeof item.DOI !== "string" ||
    !/^10\.\d{4,9}\/[^\s]+$/i.test(item.DOI)
  )
    return null;
  const doi =
    "https://doi.org/" + item.DOI.split("/").map(encodeURIComponent).join("/");
  const year = item.published?.["date-parts"]?.[0]?.[0];
  return {
    title,
    id: doi,
    doi,
    url: doi,
    authors: (item.author || [])
      .map((a) => clean(a.name || [a.given, a.family].join(" ")))
      .filter(Boolean)
      .slice(0, 12),
    year: Number.isInteger(year) ? year : null,
    venue: clean(item["container-title"]?.[0]) || null,
    abstract: clean(item.abstract).slice(0, 6000) || null,
    citedByCount: item["is-referenced-by-count"] ?? null,
    source: "Crossref",
    isOpenAccess: false,
    openAccessUrl: null,
    type: item.type ?? null,
  };
}
// Space backup requests across simultaneous review queries in this process.
let nextBackup = 0;
async function paceBackup() {
  const now = Date.now();
  const slot = Math.max(now, nextBackup);
  if (slot - now > 4000)
    throw Error("Literature service rate limit reached. Retry later.");
  nextBackup = slot + 420;
  if (slot > now)
    await new Promise((resolve) => setTimeout(resolve, slot - now));
}
/** @param {Parameters<typeof searchPapers>[0]} options */
export async function literature({
  query,
  count = 20,
  yearFrom = null,
  yearTo = null,
  apiKey = "",
  fetchImpl = fetch,
}) {
  const issue = validateSearch(query, yearFrom, yearTo, count);
  if (issue) throw Error(issue);
  try {
    const primary = await searchPapers({
      query,
      count,
      yearFrom,
      yearTo,
      apiKey,
      fetchImpl,
    });
    if (primary.papers.length) return primary;
  } catch {
    /* Use an independent public index. Never forward the OpenAlex key. */
  }
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query);
  url.searchParams.set("rows", String(count));
  url.searchParams.set(
    "filter",
    [
      "has-abstract:true",
      yearFrom && "from-pub-date:" + yearFrom,
      yearTo && "until-pub-date:" + yearTo,
    ]
      .filter(Boolean)
      .join(","),
  );
  if (fetchImpl === fetch) await paceBackup();
  const res = await fetchImpl(url, {
    signal: AbortSignal.timeout(7500),
    cache: "no-store",
  });
  if (res.status === 429)
    throw Error("Literature service rate limit reached. Retry later.");
  if (!res.ok) throw Error("Literature services are unavailable. Retry later.");
  const { message } = await res.json();
  if (!Array.isArray(message?.items))
    throw Error("Invalid literature response.");
  return {
    papers: deduplicatePapers(message.items.map(normalize).filter(Boolean)),
    total: message["total-results"] ?? null,
    provider: "Crossref",
  };
}
