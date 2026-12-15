import test from 'node:test';
import assert from 'node:assert/strict';
import {streamGemini} from './gemini-stream.js';
test('handles fragmented SSE, ignores thought parts, and captures usage',async()=>{const lines=['data: {"candidates":[{"content":{"parts":[{"text":"internal","thought":true},{"text":"Hel','lo"}]}}]}\n\ndata: {"usageMetadata":{"promptTokenCount":2}}\n\n'];const body=new ReadableStream({start(controller){for(const line of lines)controller.enqueue(new TextEncoder().encode(line));controller.close();}});const parts=[];const result=await streamGemini(body,text=>parts.push(text));assert.equal(parts.join(''),'Hello');assert.equal(result.usage.promptTokenCount,2);});
