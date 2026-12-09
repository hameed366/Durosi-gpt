import {getClient,hint,logout} from './cloud-client.mjs';
import {readRole,roleLabel} from './cloud-roles.mjs';
const $=id=>document.getElementById(id);
const status=(s,error=false)=>{$('admin-status').textContent=s;$('admin-status').dataset.error=String(error)};
let api,db,user,editing=null,items=[],members=[],assignments=[],busy=false,sessionOK=false;
function lock(v){busy=v;for(const b of document.querySelectorAll('#admin-panel button,#admin-panel input,#admin-panel select'))b.disabled=v}
function clear(){editing=null;$('draft-form').reset();$('editor-title').textContent='مسودة جديدة';$('cancel-edit').hidden=true}
function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);return b}
async function verify(){
 const {a,auth}=await getClient();const u=auth.currentUser;
 if(!u)throw new Error('denied');
 const t=await a.getIdTokenResult(u,true);
 if(t.claims.email_verified!==true||readRole(t.claims)!=='super_admin')throw new Error('denied');
 user=u;return u;
}
function deny(){sessionOK=false;items=[];members=[];assignments=[];$('assignment-list').replaceChildren();$('assignment-form').reset();$('draft-list').replaceChildren();$('member-list').replaceChildren();$('member-form').reset();clear();$('admin-panel').hidden=true;status('الدخول مخصص للمدير العام الموثق. عد إلى صفحة الحساب.',true)}
function render(){
 const list=$('draft-list');list.replaceChildren();
 $('draft-count').textContent='عدد السجلات المعروضة: '+new Intl.NumberFormat('ar-KW-u-nu-arab').format(items.length)+' (حتى ٥٠)';
 if(!items.length){list.textContent='لا توجد مسودات في السجل.';return}
 for(const item of items){
  const row=document.createElement('article');row.className='draft-row';
  const title=document.createElement('h3');title.textContent=item.title;
  const desc=document.createElement('p');desc.textContent=item.subject+' · الصف '+new Intl.NumberFormat('ar-KW-u-nu-arab').format(item.grade)+' · '+(item.state==='archived'?'مؤرشفة':'مسودة');
  const controls=document.createElement('div');controls.className='toolbar';
  controls.append(button('تعديل',()=>{if(busy||!sessionOK)return;editing=item.id;$('draft-title').value=item.title;$('draft-subject').value=item.subject;$('draft-grade').value=String(item.grade);$('editor-title').textContent='تعديل المسودة';$('cancel-edit').hidden=false;$('draft-title').focus()}),button(item.state==='archived'?'استعادة المسودة':'أرشفة',()=>mutate(async()=>api.updateDoc(api.doc(db,'durusiAdminDrafts',item.id),{state:item.state==='archived'?'draft':'archived',updatedAt:api.serverTimestamp()}))));
  row.append(title,desc,controls);list.append(row);
 }
}
function renderMembers(){
 const list=$('member-list');list.replaceChildren();
 $('member-count').textContent='العضويات المعروضة: '+new Intl.NumberFormat('ar-KW-u-nu-arab').format(members.length)+' (حتى ٥٠)';
 if(!members.length){list.textContent='لا توجد عضويات.';return}
 for(const m of members){
  const row=document.createElement('article');row.className='draft-row';
  const uid=document.createElement('p');uid.dir='ltr';uid.textContent=m.id;
  const detail=document.createElement('p');detail.textContent=roleLabel(m.role)+' · '+(m.active?'نشطة':'موقوفة');
  const controls=document.createElement('div');controls.className='toolbar';
  const role=document.createElement('select');role.setAttribute('aria-label','الدور الجديد '+m.id);
  for(const v of ['teacher','student']){const opt=document.createElement('option');opt.value=v;opt.textContent=roleLabel(v);role.append(opt)}role.value=m.role;
  const update=fields=>mutate(async()=>api.updateDoc(api.doc(db,'durusiMembers',m.id),{...fields,updatedAt:api.serverTimestamp()}));
  controls.append(role,button('حفظ الدور',()=>{if(role.value!==m.role&&confirm('تأكيد تعديل دور هذه العضوية؟'))update({role:role.value})}),button(m.active?'تعليق العضوية':'استعادة العضوية',()=>{if(confirm('تأكيد تغيير حالة العضوية؟'))update({active:!m.active})}));
  row.append(uid,detail,controls);list.append(row);
 }
}
function renderAssignments(){
 const list=$('assignment-list');list.replaceChildren();
 if(!assignments.length){list.textContent='لا توجد روابط.';return}
 for(const l of assignments){
  const row=document.createElement('article');row.className='draft-row';
  const p=document.createElement('p');p.textContent='معلم: '+l.teacherUid+' · طالب: '+l.studentUid+' · '+(l.active?'نشط':'موقوف');
  row.append(p,button(l.active?'إيقاف الربط':'استعادة الربط',()=>{if(confirm('تأكيد تغيير حالة الربط؟'))mutate(async()=>api.updateDoc(api.doc(db,'durusiAssignments',l.id),{active:!l.active,updatedAt:api.serverTimestamp()}))}));list.append(row);
 }
}
async function refresh(){
 const q=api.query(api.collection(db,'durusiAdminDrafts'),api.orderBy('updatedAt','desc'),api.limit(50));
 const snap=await api.getDocsFromServer(q);
 items=snap.docs.map(d=>({...d.data(),id:d.id}));render();
 const ms=await api.getDocsFromServer(api.query(api.collection(db,'durusiMembers'),api.orderBy('updatedAt','desc'),api.limit(50)));members=ms.docs.map(d=>({...d.data(),id:d.id}));renderMembers();
 const ls=await api.getDocsFromServer(api.query(api.collection(db,'durusiAssignments'),api.orderBy('updatedAt','desc'),api.limit(50)));assignments=ls.docs.map(d=>({...d.data(),id:d.id}));renderAssignments();
}
function showError(e){
 if(e?.code==='permission-denied'){items=[];members=[];assignments=[];$('assignment-list').replaceChildren();$('draft-list').replaceChildren();$('member-list').replaceChildren();status('قاعدة البيانات رفضت الوصول؛ قواعد الحماية الجديدة لم تُعتمد أو انتهت الصلاحية. لم يُنشر أي تعديل.',true)}
 else status('تعذر تأكيد العملية من الخادم. حدّث السجل قبل إعادة المحاولة.',true);
}
async function mutate(fn){if(busy||!sessionOK)return;lock(true);try{try{await verify()}catch(e){deny();return}await fn();await refresh();status('تمت العملية وتحديث السجل من الخادم.')}catch(e){showError(e)}finally{lock(false)}}
$('draft-form').addEventListener('submit',e=>{e.preventDefault();const title=$('draft-title').value.trim(),subject=$('draft-subject').value.trim(),grade=Number($('draft-grade').value);if(!title||!subject||title.length>120||subject.length>80||!Number.isInteger(grade)||grade<6||grade>12){status('تحقق من العنوان والمادة والصف.',true);return}mutate(async()=>{const fields={title,subject,grade,updatedAt:api.serverTimestamp()};if(editing)await api.updateDoc(api.doc(db,'durusiAdminDrafts',editing),fields);else await api.addDoc(api.collection(db,'durusiAdminDrafts'),{...fields,state:'draft',createdBy:user.uid,createdAt:api.serverTimestamp()});clear()})});
$('member-form').addEventListener('submit',e=>{
 e.preventDefault();if(!sessionOK||busy)return;
 const uid=$('member-uid').value.trim(),role=$('member-role').value;
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||uid===user.uid||!['teacher','student'].includes(role)||!$('member-confirm').checked){status('تحقق من المعرّف والدور والتأكيد.',true);return}
 mutate(async()=>{const ref=api.doc(db,'durusiMembers',uid);
 const existing=await api.getDocFromServer(ref);if(existing.exists())throw new Error('Membership exists; use existing record.');
 await api.setDoc(ref,{role,active:true,createdBy:user.uid,createdAt:api.serverTimestamp(),updatedAt:api.serverTimestamp()});
 $('member-form').reset()});
});
$('assignment-form').addEventListener('submit',e=>{
 e.preventDefault();if(busy||!sessionOK)return;
 const teacherUid=$('teacher-uid').value.trim(),studentUid=$('student-uid').value.trim();
 if(![teacherUid,studentUid].every(x=>/^[A-Za-z0-9_-]{1,128}$/.test(x))||teacherUid===studentUid||!$('assignment-confirm').checked){status('تحقق من المعرّفين والموافقة.',true);return}
 mutate(async()=>{
  const ref=api.doc(db,'durusiAssignments',teacherUid+'~'+studentUid);
  if((await api.getDocFromServer(ref)).exists())throw new Error('Existing link');
  const [t,s]=await Promise.all([teacherUid,studentUid].map(uid=>api.getDocFromServer(api.doc(db,'durusiMembers',uid))));
  if(!t.exists()||!s.exists()||t.data().role!=='teacher'||s.data().role!=='student'||t.data().active!==true||s.data().active!==true)throw new Error('Invalid membership');
  await api.setDoc(ref,{teacherUid,studentUid,active:true,createdBy:user.uid,createdAt:api.serverTimestamp(),updatedAt:api.serverTimestamp()});$('assignment-form').reset();
 });
});
$('member-refresh').addEventListener('click',()=>mutate(async()=>{}));
$('cancel-edit').addEventListener('click',clear);
$('refresh').addEventListener('click',()=>mutate(async()=>{}));
$('admin-logout').addEventListener('click',async()=>{if(busy)return;lock(true);try{await logout();deny();location.replace('cloud-account.html')}catch(e){showError(e)}finally{lock(false)}});
(async()=>{if(!hint()){deny();return}try{await verify();const {instance}=await getClient();api=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');db=api.getFirestore(instance);sessionOK=true;$('admin-panel').hidden=false;lock(true);await refresh();status('تم التحقق من صلاحية المدير وقراءة السجل من الخادم.')}catch(e){if(!sessionOK)deny();else showError(e)}finally{lock(false)}})();
