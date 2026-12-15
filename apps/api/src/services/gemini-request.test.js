import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeGeminiModel,classifyGeminiFailure,requestGemini} from './gemini-request.js';

test('normalizes model path and whitespace',()=>{
  assert.equal(normalizeGeminiModel(' models/gemini-3.5-flash-lite '),'gemini-3.5-flash-lite');
  assert.throws(()=>normalizeGeminiModel('https://example.com'),{code:'AI_MODEL_CONFIG'});
});
test('classifies provider errors without exposing raw details',()=>{
  assert.equal(classifyGeminiFailure(403,{error:{message:'private diagnostic',status:'PERMISSION_DENIED'}}).code,'AI_PROVIDER_ACCESS');
  assert.equal(classifyGeminiFailure(400,{error:{details:[{reason:'API_KEY_INVALID'}]}}).code,'AI_PROVIDER_ACCESS');
  assert.equal(classifyGeminiFailure(404,{}).code,'AI_MODEL_UNAVAILABLE');
  assert.equal(classifyGeminiFailure(429,{}).code,'AI_RATE_LIMITED');
});
test('retries transient service failure once and normalizes endpoint',async()=>{
  let calls=0;
  const fetchImpl=async(url,options)=>{
    calls++;
    assert.match(url,/\/models\/gemini-3\.5-flash-lite:streamGenerateContent\?alt=sse$/);
    assert.equal(options.headers['x-goog-api-key'],'test-key');
    return calls===1?Response.json({error:{status:'UNAVAILABLE'}},{status:503}):new Response('data: {}');
  };
  const response=await requestGemini({model:'models/gemini-3.5-flash-lite',apiKey:'test-key',body:{},streaming:true,fetchImpl,retryDelayMs:1});
  assert.equal(response.status,200);assert.equal(calls,2);
});
test('does not retry authorization, quota or invalid model errors',async()=>{
  for(const status of [400,401,403,404,429]){
    let calls=0;
    await assert.rejects(requestGemini({model:'gemini-3.5-flash-lite',apiKey:'test-key',body:{},fetchImpl:async()=>{calls++;return Response.json({error:{}},{status});},retryDelayMs:1}));
    assert.equal(calls,1);
  }
});
