# GapForge AI

**Find the gaps worth researching.** A Next.js research discovery workspace with a real, server-side [OpenAlex](https://openalex.org/) search integration. Phase 1 is an evidence-first literature explorer, **not** an AI novelty verifier.

## Phase 2: Citation map
- Open `/research/map` or select **Map citations** in literature search results.
- Search OpenAlex for verified `referenced_works` links; expand a paper to retrieve more references.
- Pan, zoom, click papers and citation arrows, filter by title or year.
- This is a sampled neighborhood, **not** an exhaustive citation graph or an AI-derived similarity map.

## Phase 1 features
- Responsive landing page and dashboard
- Search academic papers using OpenAlex (real metadata only)
- Filter year range and returned paper count (10–50)
- Sort the returned set by publication year or citation count; filter open-access records
- Publication links, author and venue metadata, citation counts, reconstructed abstracts when available
- API validation, provider errors, request timeout, deduplication, and unit tests

## Phase 3 · Challenge My Idea

Open /research/challenge from the main navigation. Enter an idea and optionally supply field, hypothesis, methodology and contribution. Expand a study to inspect its record. Copy the report or download Markdown. Clipboard access requires localhost or HTTPS.

POST /api/challenge accepts JSON with idea and optional field, hypothesis, methodology and contribution strings (1000 characters each). Use at least two informative terms for retrieval. The existing OPENALEX_API_KEY setting applies. No model key or additional service is required. Search and challenge send terms to OpenAlex, then Crossref if a query fails or has no records. Crossref supplies DOI links and abstracts where available. Maps require OpenAlex. Select Open paper to launch a new tab. Maps start with a seed paper and up to five references. Add references retrieves up to three additional papers at a time. Avoid confidential material. Successful searches are cached in server memory for five minutes (128 entries).

The rule-based review searches for direct matches, methods, experiments, negative results, limitations and competing explanations. It ranks up to eight records by idea term coverage, context and abstract availability, merging IDs, DOIs and normalized titles. Verdicts require two completed searches and two abstracts of at least 100 characters. Two matches covering at least 75% of terms indicate substantial overlap. One at 50% indicates partial overlap. Potential novelty requires four usable abstracts, lower coverage and all searches completed. These thresholds are heuristics. Synonyms, ambiguous terms and missing abstracts can change the outcome.

Excerpts are keyword-selected text, not validated claims or full-text analysis. Review suggestions are templates. No model interprets instructions or supplies citations. Check the linked records before relying on any findings.

## Project folders and map editing

Use Projects to create folders. Save questions in Explore literature or Challenge My Idea. In Paper map, choose Add paper to search for a specific publication, drag nodes to arrange them and select one to remove it or expand its references. Disconnected papers have no recorded citation in the retrieved sample. Undo edit restores the previous network. Save map creates a new snapshot with the current positions.

Projects live in localStorage on the current browser and origin. Clearing site data removes them. Share folder previews an email or clipboard summary for LinkedIn and other apps. Download folder exports a standalone HTML snapshot with map layouts and paper links. For large folders attach the file manually. Recipients get a read-only copy. Review the contents before sharing.

### Bring your own papers and add connections

Choose Save for map in literature results. In Paper map, start with your own papers or choose Add paper on an existing map. The paper tray is stored in this browser. To add external work, provide its title and an HTTP(S) link or DOI. These records are user supplied. Citation expansion requires an OpenAlex work ID.

Choose Connect papers and select two papers. A dashed copper line represents a researcher observation. Select it to edit its optional label or remove it. Solid arrows remain provider citations. Save map to keep the updated layout and notes in a project. Folder summaries and HTML downloads include your notes and external URLs.

## Local setup

Install Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**.

OpenAlex API access rules can change. If your searches receive 401/403 errors, configure an API key in `.env.local`, following [OpenAlex's current documentation](https://docs.openalex.org/). The key stays server-side.

## Validation

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

## Structure

- `src/app/` — landing, dashboard, research search and the API route
- `src/components/` — shared header and interactive search UI
- `src/lib/openalex.mjs` — academic metadata normalization and provider access
- `src/lib/openalex.test.mjs` — deterministic test fixtures; no mock papers in production
- `docs/ROADMAP.md` — planned features and honest implementation status

## Deployment

Static GitHub Pages cannot serve the API routes. Use a Next.js server with Node.js 20.9+ (npm run build followed by npm start) or a managed Next.js host. Import this repository into Vercel and use the default Next.js settings. Set any required environment variables in the deployment settings; do not expose provider credentials with `NEXT_PUBLIC_`. Deploy only after local build checks pass.

## Research integrity

OpenAlex metadata can be incomplete or inaccurate. Search rank is not a scientific judgment. Cite and read primary research before drawing conclusions. **No AI research-gap or novelty claims are generated in Phase 1.**

## Open source

MIT licensed. See `LICENSE` and `CONTRIBUTING.md`. Reports of security issues can be raised privately per `SECURITY.md`.
