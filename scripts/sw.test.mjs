import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../www/',import.meta.url);
const scope = 'https://hameed366.github.io/Durosi-gpt/';
const name = 'durusi-shell-v17-platform';
function setup() {
  const handlers = {}, stores = new Map(), deleted = [];
  let online = true, status = 200, fresh = 'network response';
  const store = n => { if (!stores.has(n)) stores.set(n,new Map()); return stores.get(n); };
  const response = (body,status=200) => new Response(body,{status});
  const caches = {
    open: async n => ({
      addAll: async paths => {for (const p of paths) {
        const url = new URL(p,root);
        const file = p === './' ? new URL('index.html',root) : url;
        assert.ok(fs.statSync(file).size>0, p);
        store(n).set(new URL(p,scope).href,response('initial:'+p));
      }},
      match: async k => store(n).get(k)?.clone(),
      put: async(k,v)=>store(n).set(k,v.clone())
    }),
    keys:async()=>[...stores.keys()],
    delete:async k=>{deleted.push(k);return stores.delete(k)}
  };
  const self = {registration:{scope},location:new URL(scope),addEventListener:(n,f)=>handlers[n]=f,
    skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  vm.runInNewContext(fs.readFileSync(new URL('sw.js',root),'utf8'),{
    self,caches,URL,Response,fetch:async()=>{if(!online)throw Error('offline');return response(fresh,status)}
  });
  const lifecycle = async n => {let p;handlers[n]({waitUntil:x=>p=x});await p;};
  const fetchEvent = (url,method='GET') => {let p;handlers.fetch({request:{url,method},respondWith:x=>p=x});return p;};
  return {lifecycle,fetchEvent,store,deleted,setOnline:v=>online=v,setStatus:v=>status=v,setFresh:v=>fresh=v};
}
test('installs all existing shell resources including the in-app logo and cleans only Durusi caches',async()=>{
  const a=setup();a.store('durusi-shell-v5-platform');a.store('hms-1.7.0');a.store('ehsa-254');
  await a.lifecycle('install');await a.lifecycle('activate');
  assert.ok(a.store(name).has(scope+'durusi-icon.svg'));
  assert.deepEqual(a.deleted,['durusi-shell-v5-platform']);
});
test('navigation serves new online HTML, then latest cached HTML offline, even with query strings',async()=>{
  const a=setup();await a.lifecycle('install');
  a.setFresh('new HTML');assert.equal(await (await a.fetchEvent(scope+'index.html?v=2')).text(),'new HTML');
  a.setOnline(false);assert.equal(await (await a.fetchEvent(scope+'index.html?v=3')).text(),'new HTML');
});
test('published content refreshes online and retains last successful copy offline or on server failure',async()=>{
  const a=setup();await a.lifecycle('install');
  a.setFresh('{"custom":{"lesson":1},"teachers":{}}');
  assert.equal((await (await a.fetchEvent(scope+'content.json?t=1')).json()).custom.lesson,1);
  a.setStatus(503);assert.equal((await (await a.fetchEvent(scope+'content.json')).json()).custom.lesson,1);
  a.setOnline(false);assert.equal((await (await a.fetchEvent(scope+'content.json?t=2')).json()).custom.lesson,1);
});
test('other apps, unknown/private paths, external origins and POST requests are not intercepted',()=>{
  const a=setup();
  assert.equal(a.fetchEvent('https://hameed366.github.io/Ehsaiagiabgpt/index.html'),undefined);
  assert.equal(a.fetchEvent(scope+'api/private'),undefined);
  assert.equal(a.fetchEvent('https://example.com/content.json'),undefined);
  assert.equal(a.fetchEvent(scope+'content.json','POST'),undefined);
});
