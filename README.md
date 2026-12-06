# GapForge AI

**Find the gaps worth researching.** A Next.js research discovery workspace with a real, server-side [OpenAlex](https://openalex.org/) search integration. Phase 1 is an evidence-first literature explorer, **not** an AI novelty verifier.

## Phase 2: Citation map\n- Open `/research/map` or select **Map citations** in literature search results.\n- Search OpenAlex for verified `referenced_works` links; expand a paper to retrieve more references.\n- Pan, zoom, click papers and citation arrows, filter by title or year.\n- This is a sampled neighborhood, **not** an exhaustive citation graph or an AI-derived similarity map.\n\n## Phase 1 features
- Responsive landing page and dashboard
- Search academic papers using OpenAlex (real metadata only)
- Filter year range and returned paper count (10–50)
- Sort the returned set by publication year or citation count; filter open-access records
- Publication links, author and venue metadata, citation counts, reconstructed abstracts when available
- API validation, provider errors, request timeout, deduplication, and unit tests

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

Import this repository into Vercel and use the default Next.js settings. Set any required environment variables in the deployment settings; do not expose provider credentials with `NEXT_PUBLIC_`. Deploy only after local build checks pass.

## Research integrity

OpenAlex metadata can be incomplete or inaccurate. Search rank is not a scientific judgment. Cite and read primary research before drawing conclusions. **No AI research-gap or novelty claims are generated in Phase 1.**

## Open source

MIT licensed. See `LICENSE` and `CONTRIBUTING.md`. Reports of security issues can be raised privately per `SECURITY.md`.
