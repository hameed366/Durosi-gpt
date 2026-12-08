import {firebaseConfig} from './firebase-config.mjs';
export const SESSION_HINT='durusi_cloud_session_hint';
let pending;
export function hint(value){try{if(value===undefined)return sessionStorage.getItem(SESSION_HINT)==='1';if(value)sessionStorage.setItem(SESSION_HINT,'1');else sessionStorage.removeItem(SESSION_HINT)}catch(_){}return false}
export function getClient(){
 if(!pending)pending=(async()=>{
  const [app,a]=await Promise.all([import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')]);
  const instance=app.getApps().find(x=>x.name==='durusi-cloud-pilot')||app.initializeApp(firebaseConfig,'durusi-cloud-pilot');
  const auth=a.getAuth(instance);
  await a.setPersistence(auth,a.browserSessionPersistence);
  await auth.authStateReady();
  return {a,auth};
 })().catch(e=>{pending=null;throw e});
 return pending;
}
export async function logout(){const {a,auth}=await getClient();await a.signOut(auth);hint(false)}
