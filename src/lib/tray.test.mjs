import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizePaper} from './openalex.mjs'
test('collected results preserve only OpenAlex reference IDs',()=>{
const node=normalizePaper({id:'https://openalex.org/W1',title:'Record',referenced_works:['https://openalex.org/W2','W3','https://example.org/W4',null]})
assert.deepEqual(node.references,['W2','W3'])
})