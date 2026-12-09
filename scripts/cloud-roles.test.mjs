import test from 'node:test';
import assert from 'node:assert/strict';
import {readRole,roleLabel} from '../www/cloud-roles.mjs';
test('recognize only namespaced, explicit Firebase roles for display',()=>{
 for(const r of ['super_admin','teacher','student']) assert.equal(readRole({durusiRole:r}),r);
 for(const c of [null,{}, {admin:true},{role:'super_admin'},{durusiRole:'__proto__'},{durusiRole:['super_admin']},{durusiRole:'unknown'}]) assert.equal(readRole(c),null);
 assert.equal(roleLabel(null),'حساب تجريبي بلا صلاحية محددة');
});

test('retired guardian claim never grants a recognized role',()=>{assert.equal(readRole({durusiRole:'guardian'}),null);assert.equal(roleLabel('guardian'),roleLabel(null));});
