import {Suspense} from 'react';
import {Header} from '@/components/header';
import {ResearchExplorer} from '@/components/research-explorer';
export default function ResearchNew(){return <><Header/><main className="container workspace"><p className="eyebrow">WORKSPACE / LITERATURE</p><div className="workspace-title"><div><h1>Literature explorer</h1><p>Search publication records, read available abstracts, and open source links.</p></div></div><Suspense fallback={<div className="loading-box">Loading research workspace…</div>}><ResearchExplorer/></Suspense></main></>}
