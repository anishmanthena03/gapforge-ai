import test from 'node:test'
import assert from 'node:assert/strict'
import {literature} from './literature.mjs'
import {challenge} from './challenge.mjs'
import {searchCitationMap} from './citation-map.mjs'
test('fail over without credentials and keep only valid DOI records',async()=>{
 const fetchImpl=async url=>{
 if(url.hostname==='api.openalex.org')return {ok:false,status:429}
 assert.equal(url.hostname,'api.crossref.org')
 assert.ok(!url.href.includes('private'))
 return Response.json({message:{items:[{title:['alpha beta gamma'],DOI:'10.1234/test',abstract:'<p>Text</p>'},{title:['alpha beta'],DOI:'invalid'}]}})
 }
 const search=query=>literature({query,apiKey:'private',fetchImpl})
 const r=await challenge({idea:'alpha beta'},search)
 assert.equal(r.ranked.length,1)
 assert.equal(r.ranked[0].id,'https://doi.org/10.1234/test')
 assert.equal(r.ranked[0].abstract,'Text')
})
test('sample one reference per result',async()=>{
 const fetchImpl=async url=>{
 if(url.pathname==='/works'){
 assert.equal(url.searchParams.get('per_page'),'3')
 return Response.json({results:[1,2,3].map(n=>({id:'W'+n,title:'Topic '+n,referenced_works:['W'+(10+n),'W'+(20+n)]}))})
 }
 return Response.json({id:url.pathname.split('/').pop(),title:'Reference'})
 }
 const r=await searchCitationMap({query:'topic',fetchImpl})
 assert.equal(r.nodes.length,6)
 assert.deepEqual(r.edges.map(e=>e.target),['W11','W12','W13'])
})