import test from 'node:test';
import assert from 'node:assert/strict';
import {listParams} from './admin-lists.js';
test('pagination limits untrusted input',()=>{assert.deepEqual(listParams({page:'2',limit:'5000',q:' abc '}),{page:2,limit:100,q:'abc',skip:100});assert.equal(listParams({page:'-4',limit:'0'}).page,1)});
