import {firebaseConfig} from './firebase-config.mjs';
import {readRole,roleLabel} from './cloud-roles.mjs';
const byId=id=>document.getElementById(id);
const status=(message,error=false)=>{byId('status').textContent=message;byId('status').dataset.error=String(error)};
let pending=null,busy=false;
const buttons=['login','reset-password','logout'].map(byId);
function setBusy(v){busy=v;buttons.forEach(b=>b.disabled=v)}
async function getClient(){
 if(!pending){pending=(async()=>{
  const [app,a]=await Promise.all([import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')]);
  const instance=app.getApps().find(x=>x.name==='durusi-cloud-pilot')||app.initializeApp(firebaseConfig,'durusi-cloud-pilot');
  const auth=a.getAuth(instance);
  await a.setPersistence(auth,a.inMemoryPersistence);
  return {a,auth};
 })().catch(e=>{pending=null;throw e})}
 return pending;
}
const messages={
 'auth/operation-not-allowed':'لم يفعّل المسؤول تسجيل الدخول بالبريد وكلمة المرور بعد.',
 'auth/unauthorized-domain':'هذا النطاق غير معتمد في إعدادات Firebase.',
 'auth/network-request-failed':'تعذر الاتصال. تحقق من الإنترنت ثم حاول مجددًا.',
 'auth/too-many-requests':'محاولات كثيرة. أعد المحاولة لاحقًا.',
 'auth/invalid-email':'تحقق من صيغة البريد الإلكتروني.',
 'auth/invalid-credential':'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.',
 'auth/user-not-found':'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.',
 'auth/wrong-password':'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.',
 'auth/user-disabled':'تعذر تسجيل الدخول. تواصل مع مسؤول المنصة.'
};
function fail(e){status(messages[e?.code]||'تعذرت العملية. تحقق من الاتصال وإعدادات المشروع ثم حاول مجددًا.',true)}
byId('cloud-login').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;setBusy(true);status('جارٍ التحقق...');
 const email=byId('email').value.trim(),password=byId('password').value;
 try{const {a,auth}=await getClient();const result=await a.signInWithEmailAndPassword(auth,email,password);const token=await a.getIdTokenResult(result.user,true);const role=readRole(token.claims);byId('cloud-role').textContent=roleLabel(role);byId('owner-panel').hidden=role!=='super_admin';byId('identity').textContent=result.user.email||'حساب Firebase';byId('login-panel').hidden=true;byId('signed-in').hidden=false;status('تم تسجيل الدخول التجريبي بنجاح.')}
 catch(e){if(pending){try{const {a,auth}=await pending;await a.signOut(auth)}catch(_){}}byId('owner-panel').hidden=true;byId('cloud-role').textContent='';fail(e)}finally{byId('password').value='';setBusy(false)}
});
byId('reset-password').addEventListener('click',async()=>{
 if(busy)return;const email=byId('email');if(!email.reportValidity())return;setBusy(true);status('جارٍ إرسال الطلب...');
 try{const {a,auth}=await getClient();await a.sendPasswordResetEmail(auth,email.value.trim());status('إذا كان البريد مسجلًا، فستصلك رسالة إعادة تعيين كلمة المرور.')}
 catch(e){if(e?.code==='auth/user-not-found')status('إذا كان البريد مسجلًا، فستصلك رسالة إعادة تعيين كلمة المرور.');else fail(e)}finally{setBusy(false)}
});
byId('logout').addEventListener('click',async()=>{
 if(busy)return;setBusy(true);try{const {a,auth}=await getClient();await a.signOut(auth);byId('identity').textContent='';byId('cloud-role').textContent='';byId('owner-panel').hidden=true;byId('signed-in').hidden=true;byId('login-panel').hidden=false;status('تم تسجيل الخروج.');byId('email').focus()}catch(e){fail(e)}finally{setBusy(false)}
});
