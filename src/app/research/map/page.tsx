import {Suspense} from 'react';
import {Header} from '@/components/header';
import {PaperMap} from '@/components/paper-map';
export default function CitationMapPage(){return <><Header/><main className="container workspace map-workspace"><p className="eyebrow">WORKSPACE / CITATION MAP</p><div className="workspace-title"><div><h1>Paper connection map</h1><p>Explore verified citation relationships between academic publications.</p></div></div><Suspense fallback={<div className="loading-box">Loading citation map…</div>}><PaperMap/></Suspense></main></>}
