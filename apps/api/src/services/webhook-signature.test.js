import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {verifyWebhook} from './webhook-signature.js';
test('webhooks authenticate original bytes and reject modified payload and stale timestamps',()=>{
 const key=Buffer.alloc(32,3),secret='whsec_'+key.toString('base64'),body=Buffer.from('{"type":"email.delivered"}'),id='msg_test',now=1700000000000,timestamp=String(now/1000);
 const signature='v1,'+createHmac('sha256',key).update(id+'.'+timestamp+'.').update(body).digest('base64');
 const input={body,id,timestamp,signature,secret,now};assert.equal(verifyWebhook(input),true);assert.equal(verifyWebhook({...input,body:Buffer.from('{}')}),false);assert.equal(verifyWebhook({...input,now:now+301000}),false);assert.equal(verifyWebhook({...input,signature:'v1,bad'}),false);
});
