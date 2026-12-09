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
 const u={uid:email==='owner@example.invalid'?'owner':email==='teacher@example.invalid'?'teacher':'student',email,role:email==='owner@example.invalid'?'super_admin':email==='teacher@example.invalid'?'teacher':'student'};
 sessionStorage.setItem(KEY,JSON.stringify(u));return {user:u};
}
export async function getIdTokenResult(u){return {claims:{durusiRole:u.role,email_verified:true}}}
export async function signOut(){sessionStorage.removeItem(KEY)}
export async function sendPasswordResetEmail(){}
"""
STORE="""const read=()=>JSON.parse(sessionStorage.getItem('mock-durusi-db')||'{}');const write=v=>sessionStorage.setItem('mock-durusi-db',JSON.stringify(v));let next=0;
export const getFirestore=()=>({});
export const collection=(db,name)=>name;
export const doc=(db,name,id)=>({name,id});
export const where=(field,op,value)=>({field,op,value});export const orderBy=()=>({});export const limit=()=>({});export const query=(...a)=>a;
export const serverTimestamp=()=>Date.now();
export async function getDocsFromServer(q){return {docs:Object.entries(read()[q[0]]||{}).filter(([id,data])=>q.slice(1).filter(x=>x.field).every(x=>data[x.field]===x.value)).map(([id,data])=>({id,data:()=>data}))}}
export async function getDocFromServer(ref){const d=read()[ref.name]?.[ref.id];return {exists:()=>!!d,data:()=>d}}
export async function setDoc(ref,data){const all=read();(all[ref.name]||={})[ref.id]=data;write(all)}
export async function addDoc(c,data){const id=String(Date.now())+'-'+(++next);await setDoc({name:c,id},data)}
export async function updateDoc(ref,fields){const all=read();const row=all[ref.name]?.[ref.id];if(!row)throw new Error('missing');Object.assign(row,fields);write(all)}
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
      await pg.locator('#member-uid').fill('student')
      assert await pg.locator('#member-role option').count()==2
      assert await pg.locator('#member-role option[value="guardian"]').count()==0
      await pg.locator('#member-role').select_option('student')
      await pg.locator('#member-confirm').check()
      await pg.locator('#member-save').click()
      await pg.locator('#member-list .draft-row').wait_for()
      assert 'الطالب' in await pg.locator('#member-list').inner_text()
      pg.on('dialog', lambda d: d.accept())
      await pg.get_by_role('button',name='تعليق العضوية',exact=True).click()
      await pg.get_by_role('button',name='استعادة العضوية',exact=True).wait_for()
      await pg.get_by_role('button',name='استعادة العضوية',exact=True).click()
      await pg.get_by_role('button',name='تعليق العضوية',exact=True).wait_for()
      await pg.locator('#member-uid').fill('teacher')
      await pg.locator('#member-role').select_option('teacher')
      await pg.locator('#member-confirm').check()
      await pg.locator('#member-save').click()
      await pg.locator('#member-list .draft-row').nth(1).wait_for()
      await pg.locator('#teacher-uid').fill('teacher')
      await pg.locator('#student-uid').fill('student')
      await pg.locator('#assignment-confirm').check()
      await pg.locator('#assignment-save').click()
      await pg.locator('#assignment-list .draft-row').wait_for()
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
      assert 'الطالب' in await pg.locator('#cloud-role').inner_text()
      await pg.locator('a[href="workspace.html"]').click()
      await pg.locator('#workspace-panel').wait_for()
      assert 'teacher' in await pg.locator('#workspace-links').inner_text()
      await pg.goto(URL+'admin.html')
      await pg.wait_for_function("document.getElementById('admin-status').dataset.error==='true'")
      assert await pg.locator('#admin-panel').is_hidden()
      await pg.goto(URL+'cloud-account.html')
      await pg.locator('#signed-in').wait_for()
      await pg.locator('#logout').click()
      await pg.locator('#login-panel').wait_for()
     assert await pg.locator('#owner-panel').is_hidden()
     assert await pg.evaluate("sessionStorage.getItem('mock-firebase-session')===null")
    await pg.locator('#email').fill('teacher@example.invalid')
    await pg.locator('#password').fill('test-password')
    await pg.locator('#login').click()
    await pg.locator('#signed-in').wait_for()
    await pg.locator('a[href="workspace.html"]').click()
    await pg.locator('#teacher-studio').click()
    await pg.locator('#studio-editor').wait_for()
    await pg.locator('#lesson-title').fill('درس معلم')
    await pg.locator('#lesson-subject').fill('رياضيات')
    await pg.locator('#lesson-unit').fill('الوحدة الأولى')
    await pg.locator('#lesson-save').click()
    await pg.locator('#lesson-list .draft-row').wait_for()
    await pg.get_by_role('button',name='إرسال للمراجعة',exact=True).click()
    await pg.locator('#lesson-list').get_by_text('بانتظار المراجعة',exact=False).wait_for()
    await pg.locator('#studio-logout').click()
    await pg.locator('#login-panel').wait_for()
    await pg.locator('#email').fill('owner@example.invalid')
    await pg.locator('#password').fill('test-password')
    await pg.locator('#login').click()
    await pg.locator('#signed-in').wait_for()
    await pg.locator('a[href="admin.html"]').click()
    await pg.locator('#admin-panel').wait_for()
    await pg.locator('#review-studio').click()
    await pg.get_by_role('button',name='اعتماد الوصف',exact=True).click()
    await pg.locator('#lesson-list').get_by_text('معتمد للمحتوى فقط',exact=False).wait_for()
    assert await pg.locator('#studio-editor').is_hidden()
    await context.close()
   await browser.close()
if __name__=='__main__':
 server=subprocess.Popen([sys.executable,'-m','http.server','8766','--bind','127.0.0.1','--directory','www'],cwd=ROOT)
 try:
  time.sleep(1);asyncio.run(main())
 finally:
  server.terminate();server.wait()
