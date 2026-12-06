import { Suspense } from 'react';
import { Header } from '@/components/header';
import { ResearchExplorer } from '@/components/research-explorer';
export default function ResearchNew(){return <><Header/><main className="container workspace"><div className="eyebrow">GAPFORGE / LITERATURE EXPLORER</div><div className="workspace-title"><div><h1>Explore the literature.</h1><p>Ask a research question. Find publications with source links and searchable metadata.</p></div></div><Suspense fallback={<div className="loading-box">Loading research workspace…</div>}><ResearchExplorer/></Suspense></main></>}
