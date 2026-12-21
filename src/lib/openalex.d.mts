export interface Paper {
 id: string; references?:string[]; title: string; authors: string[]; year: number | null; venue: string | null;
 abstract: string | null; doi: string | null; url: string | null; openAccessUrl: string | null;
 citedByCount: number | null; isOpenAccess: boolean; type: string | null; source: string;
}
export function reconstructAbstract(index: Record<string, number[]> | null | undefined): string | null;
export function safeExternalLink(value: unknown): string | null;
export function normalizePaper(work: unknown): Paper | null;
export function deduplicatePapers(papers: Paper[]): Paper[];
export function validateSearch(query: string, yearFrom: number | null, yearTo: number | null, count: number): string | null;
export function buildOpenAlexUrl(opts: {query:string;yearFrom?:number|null;yearTo?:number|null;count:number;apiKey?:string}): URL;
export function searchPapers(opts: {query:string;yearFrom?:number|null;yearTo?:number|null;count?:number;apiKey?:string;fetchImpl?:typeof fetch}):Promise<{papers:Paper[];total:number|null;provider:string}>;
