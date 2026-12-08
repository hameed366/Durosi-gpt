"""Regression test: mocked Firebase transport only; no live user or network."""
import asyncio, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
URL='http://127.0.0.1:8766/'
APP="export const getApps=()=>[];export const initializeApp=(c,n)=>({name:n});"
CONFIG="export const dedicatedProjectId=\"durusi-test-isolated\";export const firebaseConfig={projectId:dedicatedProjectId,authDomain:dedicatedProjectId+\".firebaseapp.com\",apiKey:\"fake-key-for-mocked-transport-only\",appId:\"1:123:web:abc\"};"
AUTH="""const KEY='mock-firebase-session';
const read=()=>JSON.parse(sessionStorage.getItem(KEY)||'null');
const auth={get currentUser(){return read()},authStateReady:async()=>{}};
export const getAuth=()=>auth;
export const browserSessionPersistence={};
export const setPersistence=async()=>{};
export async function signInWithEmailAndPassword(a,email,pw){
 if(pw!=='test-password')throw {code:'auth/invalid-credential'};
 const u={uid:email==='owner@example.invalid'?'owner':'student',email,role:email==='owner@example.invalid'?'super_admin':'student'};
 sessionStorage.setItem(KEY,JSON.stringify(u));return {user:u};
}
export async function getIdTokenResult(u){return {claims:{durusiRole:u.role,email_verified:true}}}
export async function signOut(){sessionStorage.removeItem(KEY)}
export async function sendPasswordResetEmail(){}
"""
STORE="""let records=[];let next=0;
export const getFirestore=()=>({});
export const collection=(db,name)=>name;
export const doc=(db,name,id)=>id;
export const orderBy=()=>({});export const limit=()=>({});export const query=(...a)=>a;
export const serverTimestamp=()=>Date.now();
export async function getDocsFromServer(){return {docs:records.map(({id,...data})=>({id,data:()=>data}))}}
export async function addDoc(c,data){records.push({...data,id:String(++next)})}
export async function updateDoc(id,fields){const r=records.find(d=>d.id===id);if(!r)throw new Error("missing");Object.assign(r,fields)}
"""
async def main():
 async with async_playwright() as p:
  for engine in (p.chromium,p.webkit):
   browser=await engine.launch()
   for width,height in [(390,844),(844,390),(590,820),(1440,900)]:
    context=await browser.new_context(viewport={'width':width,'height':height},service_workers='block')
    async def route(r):
     u=r.request.url
     if u.endswith('/firebase-config.mjs'): await r.fulfill(status=200,content_type='text/javascript',body=CONFIG)
     elif u.endswith('/firebase-app.js'): await r.fulfill(status=200,content_type='text/javascript',body=APP,headers={'Access-Control-Allow-Origin':'*'})
     elif u.endswith('/firebase-auth.js'): await r.fulfill(status=200,content_type='text/javascript',body=AUTH,headers={'Access-Control-Allow-Origin':'*'})
     elif u.endswith('/firebase-firestore.js'): await r.fulfill(status=200,content_type='text/javascript',body=STORE,headers={'Access-Control-Allow-Origin':'*'})
     elif u.startswith(URL): await r.continue_()
     else: await r.abort()
    await context.route('**/*',route)
    await context.add_init_script("if(!localStorage.getItem('durusi_v1')) localStorage.setItem('durusi_v1',JSON.stringify({name:'طالب تجريبي',grade:8,done:{'8|fixture':1}}))")
    pg=await context.new_page()
    await pg.goto(URL+'admin.html')
    await pg.wait_for_function("document.getElementById('admin-status').dataset.error==='true'")
    assert await pg.locator('#admin-panel').is_hidden()
    await pg.goto(URL+'cloud-account.html')
    for email,owner in [('owner@example.invalid',True),('student@example.invalid',False)]:
     await pg.locator('#email').fill(email)
     await pg.locator('#password').fill('test-password')
     await pg.locator('#login').click()
     await pg.locator('#signed-in').wait_for()
     assert await pg.locator('#owner-panel').is_visible()==owner
     assert await pg.locator('#password').input_value()==''
     await pg.reload()
     await pg.locator('#signed-in').wait_for()
     assert await pg.locator('#owner-panel').is_visible()==owner
     assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
     if owner:
      await pg.locator('a[href="admin.html"]').click()
      await pg.locator('#admin-panel').wait_for()
      await pg.locator('#save-draft').wait_for()
      await pg.locator('#draft-title').fill('درس تجريبي')
      await pg.locator('#draft-subject').fill('رياضيات')
      await pg.locator('#draft-grade').select_option('8')
      await pg.locator('#save-draft').click()
      await pg.locator('.draft-row').wait_for()
      assert 'درس تجريبي' in await pg.locator('.draft-row').inner_text()
      await pg.get_by_role('button',name='تعديل',exact=True).click()
      await pg.locator('#draft-title').fill('عنوان معدل')
      await pg.locator('#save-draft').click()
      await pg.locator('.draft-row h3').filter(has_text='عنوان معدل').wait_for()
      await pg.get_by_role('button',name='أرشفة',exact=True).click()
      await pg.get_by_role('button',name='استعادة المسودة',exact=True).wait_for()
      assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
      await pg.locator('a[href="cloud-account.html"]').click()
      await pg.locator('#signed-in').wait_for()
      await pg.locator('a[href="index.html"]').click()
      await pg.locator('#nav [data-v=account]').click()
      await pg.locator('[data-act=cloudLogout]').click()
      await pg.wait_for_function("sessionStorage.getItem('mock-firebase-session')===null")
      assert await pg.evaluate("JSON.parse(localStorage.getItem('durusi_v1')).done['8|fixture']===1")
      await pg.locator('a[href="cloud-account.html"]').click()
      await pg.locator('#login-panel').wait_for()
     else:
      await pg.goto(URL+'admin.html')
      await pg.wait_for_function("document.getElementById('admin-status').dataset.error==='true'")
      assert await pg.locator('#admin-panel').is_hidden()
      await pg.goto(URL+'cloud-account.html')
      await pg.locator('#signed-in').wait_for()
      await pg.locator('#logout').click()
      await pg.locator('#login-panel').wait_for()
     assert await pg.locator('#owner-panel').is_hidden()
     assert await pg.evaluate("sessionStorage.getItem('mock-firebase-session')===null")
    await context.close()
   await browser.close()
if __name__=='__main__':
 server=subprocess.Popen([sys.executable,'-m','http.server','8766','--bind','127.0.0.1','--directory','www'],cwd=ROOT)
 try:
  time.sleep(1);asyncio.run(main())
 finally:
  server.terminate();server.wait()
