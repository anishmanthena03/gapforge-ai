import type {Paper} from './openalex.mjs';
export interface CitationNode extends Omit<Paper,'id'> {id:string;references?:string[]}
export interface CitationEdge {id:string;source:string;target:string;type:'citation';provider:'OpenAlex'}
export interface CitationGraph {nodes:CitationNode[];edges:CitationEdge[]}
export function workId(input:unknown):string|null;
export function buildCitationGraph(works:unknown[]):CitationGraph;
export function searchCitationMap(options:{query:string;mode?:string;count?:number;apiKey?:string;fetchImpl?:typeof fetch}):Promise<CitationGraph & {query:string;primaryIds:string[];sampled:boolean}>;
export function expandCitationMap(options:{id:string;exclude?:string[];apiKey?:string;fetchImpl?:typeof fetch}):Promise<CitationGraph & {expandedId:string;sampled:boolean}>;
export function mergeCitationGraphs(first:CitationGraph,second:CitationGraph):CitationGraph;