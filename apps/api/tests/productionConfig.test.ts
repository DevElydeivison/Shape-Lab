import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allowedOrigins,isAllowedMutation,validateProductionConfig} from '../src/security.js';

test('production must not allow http origins',()=>{
 assert.ok(validateProductionConfig({NODE_ENV:'production',DATABASE_URL:'postgresql://db/app',WEB_ORIGIN:'http://site.example',TRUST_PROXY:'1'}).length>0);
});
test('multiple configured frontend origins work',()=>{
 const origins=allowedOrigins('https://app.example,https://preview.example');
 assert.equal(isAllowedMutation('PATCH','https://preview.example',undefined,origins),true);
 assert.equal(isAllowedMutation('PATCH','https://other.example',undefined,origins),false);
});
test('invalid referer is rejected safely',()=>{
 assert.equal(isAllowedMutation('DELETE',undefined,'not-a-url',allowedOrigins('https://app.example')),false);
});
