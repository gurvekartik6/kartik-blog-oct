import test from 'node:test';
import assert from 'node:assert/strict';
import {emailTransport,classifyResend,classifySmtp,recoveryFilter} from './email-policy.js';
const both={RESEND_API_KEY:'example',EMAIL_FROM:'example',SMTP_HOST:'host',SMTP_USER:'user',SMTP_PASS:'pass'};
test('auto selects Resend even when SMTP is configured',()=>{assert.deepEqual(emailTransport(both),{mode:'auto',selected:'resend',configured:true,resendConfigured:true,smtpConfigured:true});});
test('explicit selection never falls back',()=>{assert.equal(emailTransport({...both,EMAIL_PROVIDER:'smtp'}).selected,'smtp');assert.equal(emailTransport({EMAIL_PROVIDER:'resend',SMTP_HOST:'host',SMTP_USER:'user',SMTP_PASS:'pass'}).configured,false);});
test('known rejections versus ambiguous failures',()=>{for(const status of [401,403,429])assert.equal(classifyResend(status).outcome,'rejected');for(const status of [408,409,500,503])assert.equal(classifyResend(status).outcome,'uncertain');assert.equal(classifyResend(422).retryable,false);assert.equal(classifySmtp({code:'EAUTH'}).outcome,'rejected');assert.equal(classifySmtp({code:'ETIMEDOUT'}).outcome,'uncertain');});
test('recovery only includes explicit rejected, retryable rows without provider ID and below attempt cap',()=>{const filter=recoveryFilter('campaign');assert.equal(filter.status,'rejected');assert.equal(filter.retryable,true);assert.deepEqual(filter.attempts,{$lt:3});assert.equal(filter.$or.length,3);});
