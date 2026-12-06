import test from 'node:test';
import assert from 'node:assert/strict';
import {workId,buildCitationGraph,mergeCitationGraphs,searchCitationMap,expandCitationMap} from './citation-map.mjs';
const A='https://openalex.org/W123';
const B='https://openalex.org/W456';
const C='https://openalex.org/W789';
const paper=(id,references=[])=>({id,title:id,authorships:[],referenced_works:references});
test('accepts only valid OpenAlex work identifiers',()=>{
 assert.equal(workId(A),'W123');
 assert.equal(workId('W456'),'W456');
 assert.equal(workId('https://evil.com/W123'),null);
 assert.equal(workId('W123/../../x'),null);
});
test('citation arrows point from citing to cited work',()=>{
 const graph=buildCitationGraph([paper(A,[B]),paper(B)]);
 assert.deepEqual(graph.edges.map(e=>[e.source,e.target]),[['W123','W456']]);
 assert.equal(graph.edges[0].type,'citation');
});
test('no edge exists if cited publication not retrieved',()=>{
 assert.equal(buildCitationGraph([paper(A,[B])]).edges.length,0);
});
test('does not fabricate edges from related_works',()=>{
 assert.equal(buildCitationGraph([{...paper(A),related_works:[B]},paper(B)]).edges.length,0);
});
test('duplicate work records and reference IDs are deduplicated',()=>{
 const graph=buildCitationGraph([paper(A,[B,B]),paper(A,[B]),paper(B)]);
 assert.equal(graph.nodes.length,2);
 assert.equal(graph.edges.length,1);
});
test('self-references are ignored',()=>{
 assert.equal(buildCitationGraph([paper(A,[A])]).edges.length,0);
});
test('invalid works never become graph nodes',()=>{
 assert.equal(buildCitationGraph([{id:'bad',title:'Bad'},{id:A}]).nodes.length,0);
});
test('graph merge retains old nodes and deduplicates edges',()=>{
 const g=buildCitationGraph([paper(A,[B]),paper(B)]);
 const merged=mergeCitationGraphs(g,g);
 assert.equal(merged.nodes.length,2);
 assert.equal(merged.edges.length,1);
});
test('search retrieves real work metadata and verified reference neighbors',async()=>{
 const fetchImpl=async url=>{
  const path=new URL(url).pathname;
  if(path==='/works')return {ok:true,json:async()=>({results:[paper(A,[B])],meta:{count:1}})};
  if(path==='/works/W456')return {ok:true,json:async()=>paper(B)};
  throw Error('unexpected request');
 };
 const g=await searchCitationMap({query:'robot learning',count:10,fetchImpl});
 assert.equal(g.nodes.length,2);
 assert.equal(g.edges[0].id,'W123->W456');
 assert.equal(g.sampled,true);
});
test('expansion reveals verified references',async()=>{
 const fetchImpl=async url=>({ok:true,json:async()=>new URL(url).pathname.endsWith('W123')?paper(A,[C]):paper(C)});
 const g=await expandCitationMap({id:'W123',fetchImpl});
 assert.equal(g.edges[0].target,'W789');
});
test('invalid expansion never calls provider',async()=>{
 await assert.rejects(expandCitationMap({id:'malicious-url'}),/Invalid/);
});
test('OpenAlex failures return actionable errors',async()=>{
 const fetchImpl=async()=>({ok:false,status:429});
 await assert.rejects(searchCitationMap({query:'robot learning',fetchImpl}),/rate limit/);
});
test('missing reference metadata does not create fake nodes',async()=>{
 const fetchImpl=async url=>new URL(url).pathname==='/works'?{ok:true,json:async()=>({results:[paper(A,[B])]})}:{ok:false,status:404};
 const g=await searchCitationMap({query:'robot learning',fetchImpl});
 assert.equal(g.nodes.length,1);
 assert.equal(g.edges.length,0);
});
