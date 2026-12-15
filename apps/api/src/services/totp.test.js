import test from 'node:test';
import assert from 'node:assert/strict';
import {totpAt,verifyTotp} from './totp.js';
test('RFC 6238 SHA1 six-digit code and validation',()=>{
  const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(totpAt(secret,1),'287082');
  assert.equal(verifyTotp(secret,'287082',59000),1);
  assert.equal(verifyTotp(secret,'287082',300000),null);
  assert.equal(verifyTotp(secret,'not-code',59000),null);
});
