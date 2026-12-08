import {getClient,hint,logout} from './cloud-client.mjs';
import {readRole} from './cloud-roles.mjs';
const $=id=>document.getElementById(id);
const status=(s,error=false)=>{$('admin-status').textContent=s;$('admin-status').dataset.error=String(error)};
let api,db,user,editing=null,items=[],busy=false,sessionOK=false;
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
function deny(){sessionOK=false;items=[];$('draft-list').replaceChildren();clear();$('admin-panel').hidden=true;status('الدخول مخصص للمدير العام الموثق. عد إلى صفحة الحساب.',true)}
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
async function refresh(){
 const q=api.query(api.collection(db,'durusiAdminDrafts'),api.orderBy('updatedAt','desc'),api.limit(50));
 const snap=await api.getDocsFromServer(q);
 items=snap.docs.map(d=>({...d.data(),id:d.id}));render();
}
function showError(e){
 if(e?.code==='permission-denied'){items=[];$('draft-list').replaceChildren();status('قاعدة البيانات رفضت الوصول؛ قواعد الحماية الجديدة لم تُعتمد أو انتهت الصلاحية. لم يُنشر أي تعديل.',true)}
 else status('تعذر تأكيد العملية من الخادم. حدّث السجل قبل إعادة المحاولة.',true);
}
async function mutate(fn){if(busy||!sessionOK)return;lock(true);try{try{await verify()}catch(e){deny();return}await fn();await refresh();status('تمت العملية وتحديث السجل من الخادم.')}catch(e){showError(e)}finally{lock(false)}}
$('draft-form').addEventListener('submit',e=>{e.preventDefault();const title=$('draft-title').value.trim(),subject=$('draft-subject').value.trim(),grade=Number($('draft-grade').value);if(!title||!subject||title.length>120||subject.length>80||!Number.isInteger(grade)||grade<6||grade>12){status('تحقق من العنوان والمادة والصف.',true);return}mutate(async()=>{const fields={title,subject,grade,updatedAt:api.serverTimestamp()};if(editing)await api.updateDoc(api.doc(db,'durusiAdminDrafts',editing),fields);else await api.addDoc(api.collection(db,'durusiAdminDrafts'),{...fields,state:'draft',createdBy:user.uid,createdAt:api.serverTimestamp()});clear()})});
$('cancel-edit').addEventListener('click',clear);
$('refresh').addEventListener('click',()=>mutate(async()=>{}));
$('admin-logout').addEventListener('click',async()=>{if(busy)return;lock(true);try{await logout();deny();location.replace('cloud-account.html')}catch(e){showError(e)}finally{lock(false)}});
(async()=>{if(!hint()){deny();return}try{await verify();const {instance}=await getClient();api=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');db=api.getFirestore(instance);sessionOK=true;$('admin-panel').hidden=false;lock(true);await refresh();status('تم التحقق من صلاحية المدير وقراءة السجل من الخادم.')}catch(e){if(!sessionOK)deny();else showError(e)}finally{lock(false)}})();
