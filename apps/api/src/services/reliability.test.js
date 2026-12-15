import test from 'node:test';
import assert from 'node:assert/strict';
import {cacheGroup,affectedCacheGroups} from './cache-policy.js';
import {settingsSchema,publicSettings} from '../schemas.js';
test('settings validate links and expose supported fields only',()=>{assert.equal(settingsSchema.safeParse({navigation:[{label:'Bad',href:'//other.example'}]}).success,false);assert.deepEqual(publicSettings({siteName:'Journal',privateKey:'hidden'}),{siteName:'Journal'});assert.equal(settingsSchema.safeParse({socialLinks:[{label:'Bad',url:'javascript:alert(1)'}]}).success,false)});
test('newsletter progress does not invalidate public cache and user-specific article responses are not cached',()=>{assert.equal(cacheGroup('/api/posts/my-post'),null);assert.equal(cacheGroup('/api/series/java'),'series');assert.deepEqual(affectedCacheGroups('/api/admin/newsletter/broadcast/id/process'),[]);assert.deepEqual(affectedCacheGroups('/api/admin/posts/id'),['articles','series'])});
