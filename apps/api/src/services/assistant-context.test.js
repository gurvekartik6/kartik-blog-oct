import test from 'node:test';
import assert from 'node:assert/strict';
import {plainText,relevantExcerpt,buildReferenceFallback} from './assistant-context.js';
test('strips markup and bounds relevant excerpt',()=>{
 const input='<p>'+('unrelated text '.repeat(250))+' dependency injection with constructor services '+('end '.repeat(1000))+'</p>';
 const result=relevantExcerpt(input,'Explain dependency injection',2200);
 assert.ok(result.includes('dependency injection'));assert.ok(result.length<=2200);
 assert.equal(plainText('<p>one</p><p>two</p>'),'one two');
});
test('reference fallback is clearly labeled and links published references',()=>{
 const answer=buildReferenceFallback([{title:'Java',slug:'java',excerpt:'Java notes'}],'https://example.com','Java');
 assert.match(answer,/not an AI-generated answer/);assert.match(answer,/https:\/\/example.com\/blog\/java/);
});
