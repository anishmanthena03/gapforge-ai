/** OpenAlex paper search / normalization — no invented metadata. */
export function reconstructAbstract(index) {
  if (!index || typeof index !== 'object' || Array.isArray(index)) return null;
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (Number.isInteger(pos) && pos >= 0 && pos < 100000) words.push([pos, word]);
    }
  }
  if (!words.length) return null;
  words.sort((a,b) => a[0] - b[0]);
  return words.map(([,word]) => word).join(' ').slice(0, 6000);
}
export function safeExternalLink(value) {
  if (typeof value !== 'string') return null;
  try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) ? url.toString() : null; }
  catch { return null; }
}
export function normalizePaper(work) {
  if (!work || typeof work !== 'object' || !work.id || !work.title) return null;
  const authors = Array.isArray(work.authorships) ? work.authorships
    .map(a => a?.author?.display_name).filter(n => typeof n === 'string' && n.trim()).slice(0,12) : [];
  const doi = safeExternalLink(work.doi);
  const openAlexUrl = safeExternalLink(work.id);
  return {
    references: Array.isArray(work.referenced_works) ? work.referenced_works
      .filter(id => typeof id === 'string' && /^(?:https:\/\/openalex\.org\/)?W[1-9]\d*$/.test(id))
      .map(id => id.replace('https://openalex.org/', '')) : [],
    id: String(work.id), title: String(work.title).trim(), authors,
    year: Number.isInteger(work.publication_year) ? work.publication_year : null,
    venue: work.primary_location?.source?.display_name || null,
    abstract: reconstructAbstract(work.abstract_inverted_index),
    doi,
    url: doi || safeExternalLink(work.primary_location?.landing_page_url) || openAlexUrl,
    openAccessUrl: safeExternalLink(work.best_oa_location?.pdf_url || work.best_oa_location?.landing_page_url),
    citedByCount: Number.isInteger(work.cited_by_count) ? work.cited_by_count : null,
    isOpenAccess: work.open_access?.is_oa === true,
    type: typeof work.type === 'string' ? work.type : null,
    source: 'OpenAlex',
  };
}
export function deduplicatePapers(papers) {
  const seen = new Set();
  return papers.filter(p => {
    const key = p.doi?.toLowerCase() || p.id || `${p.title.toLowerCase()}|${p.year ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
export function validateSearch(query, yearFrom, yearTo, count) {
  if (typeof query !== 'string' || query.trim().length < 3 || query.trim().length > 300)
    return 'Enter a research question between 3 and 300 characters.';
  const now = new Date().getUTCFullYear();
  if (yearFrom != null && (!Number.isInteger(yearFrom) || yearFrom < 1800 || yearFrom > now + 1)) return 'Invalid starting year.';
  if (yearTo != null && (!Number.isInteger(yearTo) || yearTo < 1800 || yearTo > now + 1)) return 'Invalid ending year.';
  if (yearFrom != null && yearTo != null && yearTo < yearFrom) return 'Ending year must be after starting year.';
  if (!Number.isInteger(count) || count < 1 || count > 50) return 'Paper count must be between 1 and 50.';
  return null;
}
export function buildOpenAlexUrl({query,yearFrom,yearTo,count,apiKey}) {
  const url = new URL('https://api.openalex.org/works');
  url.searchParams.set('search', query.trim());
  url.searchParams.set('per_page', String(count));
  const filters = [];
  if (yearFrom != null) filters.push(`from_publication_date:${yearFrom}-01-01`);
  if (yearTo != null) filters.push(`to_publication_date:${yearTo}-12-31`);
  if (filters.length) url.searchParams.set('filter',filters.join(','));
  if (apiKey) url.searchParams.set('api_key',apiKey);
  return url;
}
export async function searchPapers({query,yearFrom=null,yearTo=null,count=20,apiKey='',fetchImpl=fetch}) {
  const problem = validateSearch(query,yearFrom,yearTo,count);
  if (problem) throw new Error(problem);
  const url = buildOpenAlexUrl({query,yearFrom,yearTo,count,apiKey});
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetchImpl(url, {headers:{Accept:'application/json'},signal:controller.signal,cache:'no-store'});
    if (!response.ok) {
      if (response.status===429) throw new Error('OpenAlex rate limit reached. Please try again later.');
      if (response.status===401 || response.status===403) throw new Error('OpenAlex rejected this request. Check API access settings.');
      throw new Error(`OpenAlex is unavailable (HTTP ${response.status}). Please retry.`);
    }
    const data = await response.json();
    if (!Array.isArray(data?.results)) throw new Error('OpenAlex returned an unexpected response.');
    return { papers:deduplicatePapers(data.results.map(normalizePaper).filter(Boolean)),
      total:Number.isInteger(data.meta?.count) ? data.meta.count : null, provider:'OpenAlex' };
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('The paper search timed out. Please try again.');
    throw error;
  } finally { clearTimeout(timeout); }
}
