import {getClient,logout} from './cloud-client.mjs';
import {effectiveRole} from './cloud-membership.mjs';
const $=id=>document.getElementById(id);
let busy=false;
async function load(){
 if(busy)return;busy=true;$('workspace-panel').hidden=true;$('workspace-links').replaceChildren();
 try{
  const {a,auth,instance}=await getClient(),u=auth.currentUser;
  if(!u)throw Error('denied');
  const role=await effectiveRole((await a.getIdTokenResult(u,true)).claims,u,instance);
  if(!['teacher','student'].includes(role))throw Error('denied');
  const f=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  const q=f.query(f.collection(f.getFirestore(instance),'durusiAssignments'),f.where(role==='teacher'?'teacherUid':'studentUid','==',u.uid),f.where('active','==',true),f.limit(50));
  const snap=await f.getDocsFromServer(q);
  $('teacher-studio').hidden=role!=='teacher';
  $('workspace-title').textContent=role==='teacher'?'مساحة المعلم':'مساحة الطالب';
  $('links-title').textContent=role==='teacher'?'الطلاب المرتبطون':'المعلمون المرتبطون';
  const list=$('workspace-links');
  for(const d of snap.docs){const p=document.createElement('p');p.dir='ltr';p.textContent=d.data()[role==='teacher'?'studentUid':'teacherUid'];list.append(p)}
  if(!snap.docs.length)list.textContent='لا توجد روابط معتمدة.';
  $('workspace-status').textContent='تم جلب الروابط من الخادم (حتى ٥٠).';$('workspace-panel').hidden=false;
 }catch(e){$('workspace-status').textContent='تعذر جلب الروابط أو لا توجد عضوية نشطة. عد إلى صفحة الحساب.'}
 finally{busy=false}
}
$('workspace-refresh').addEventListener('click',load);
$('workspace-logout').addEventListener('click',async()=>{if(busy)return;try{await logout();location.replace('cloud-account.html')}catch(e){$('workspace-status').textContent='تعذر تسجيل الخروج.'}});
load();
