import test from 'node:test';
import assert from 'node:assert/strict';
import {validDedicatedConfig} from '../www/cloud-project.mjs';
import {cloudConfigured,getClient} from '../www/cloud-client.mjs';
const cfg=id=>({projectId:id,authDomain:id+'.firebaseapp.com',apiKey:'fake-key-for-unit-test-only',appId:'1:123:web:abc'});
test('reject missing, shared or mismatched projects before Firebase SDK load',async()=>{
 assert.equal(validDedicatedConfig(null,null),false);
 assert.equal(validDedicatedConfig(cfg('durusi-8ad89'),'durusi-8ad89'),false);
 assert.equal(validDedicatedConfig(cfg('other-project'),'durusi-pro-test'),false);
 assert.equal(validDedicatedConfig(cfg('durusi-pro-test'),'durusi-pro-test'),true);
 assert.equal(cloudConfigured,false);
 await assert.rejects(getClient(),{code:'durusi/cloud-not-configured'});
});
