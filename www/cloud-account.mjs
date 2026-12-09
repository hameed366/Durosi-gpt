import {getClient,hint,logout,cloudConfigured} from './cloud-client.mjs';
import {roleLabel} from './cloud-roles.mjs';
import {effectiveRole} from './cloud-membership.mjs';
const byId=id=>document.getElementById(id);
const status=(message,error=false)=>{byId('status').textContent=message;byId('status').dataset.error=String(error)};
let busy=false;
const buttons=['login','reset-password','logout'].map(byId);
function setBusy(v){busy=v;buttons.forEach(b=>b.disabled=v||!cloudConfigured)}
const messages={
 'durusi/cloud-not-configured':'الحساب السحابي متوقف إلى أن يُربط بمشروع Firebase مستقل لدروسي.',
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
 e.preventDefault();if(busy||!cloudConfigured)return;setBusy(true);status('جارٍ التحقق...');
 const email=byId('email').value.trim(),password=byId('password').value;
 try{const {a,auth,instance}=await getClient();const result=await a.signInWithEmailAndPassword(auth,email,password);const token=await a.getIdTokenResult(result.user,true);const role=await effectiveRole(token.claims,result.user,instance);hint(true);byId('cloud-role').textContent=roleLabel(role);byId('owner-panel').hidden=role!=='super_admin';byId('member-workspace').hidden=!['teacher','student'].includes(role);byId('identity').textContent=result.user.email||'حساب Firebase';byId('login-panel').hidden=true;byId('signed-in').hidden=false;status('تم تسجيل الدخول التجريبي بنجاح.')}
 catch(e){try{await logout()}catch(_){}byId('owner-panel').hidden=true;byId('member-workspace').hidden=true;byId('cloud-role').textContent='';fail(e)}finally{byId('password').value='';setBusy(false)}
});
byId('reset-password').addEventListener('click',async()=>{
 if(busy||!cloudConfigured)return;const email=byId('email');if(!email.reportValidity())return;setBusy(true);status('جارٍ إرسال الطلب...');
 try{const {a,auth}=await getClient();await a.sendPasswordResetEmail(auth,email.value.trim());status('إذا كان البريد مسجلًا، فستصلك رسالة إعادة تعيين كلمة المرور.')}
 catch(e){if(e?.code==='auth/user-not-found')status('إذا كان البريد مسجلًا، فستصلك رسالة إعادة تعيين كلمة المرور.');else fail(e)}finally{setBusy(false)}
});
byId('logout').addEventListener('click',async()=>{
 if(busy||!cloudConfigured)return;setBusy(true);try{await logout();byId('identity').textContent='';byId('cloud-role').textContent='';byId('owner-panel').hidden=true;byId('member-workspace').hidden=true;byId('signed-in').hidden=true;byId('login-panel').hidden=false;status('تم تسجيل الخروج.');byId('email').focus()}catch(e){fail(e)}finally{setBusy(false)}
});

// Restore only a real Firebase session; the hint is not an authorization decision.
if(!cloudConfigured){hint(false);setBusy(false);byId('email').disabled=true;byId('password').disabled=true;status(messages['durusi/cloud-not-configured'],true)}
else {byId('email').disabled=false;byId('password').disabled=false;setBusy(false);status('أدخل بيانات الحساب التجريبي الذي أنشأه المسؤول.')}
if(cloudConfigured&&hint()){(async()=>{setBusy(true);try{const {a,auth,instance}=await getClient();const u=auth.currentUser;if(!u){hint(false);return}const t=await a.getIdTokenResult(u,true);const role=await effectiveRole(t.claims,u,instance);byId('identity').textContent=u.email||'حساب Firebase';byId('cloud-role').textContent=roleLabel(role);byId('owner-panel').hidden=role!=='super_admin';byId('member-workspace').hidden=!['teacher','student'].includes(role);byId('login-panel').hidden=true;byId('signed-in').hidden=false;status('جلسة Firebase الحالية')}catch(e){fail(e)}finally{setBusy(false)}})()}
