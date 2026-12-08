import {getClient,logout} from './cloud-client.mjs';
import {effectiveRole} from './cloud-membership.mjs';
const $=id=>document.getElementById(id);
let f,db,user,role,busy=false,editing=null;
const labels={draft:'مسودة',submitted:'بانتظار المراجعة',approved:'معتمد للمحتوى فقط',rejected:'معاد للتعديل'};
function status(s){$('studio-status').textContent=s}
function lock(v){busy=v;for(const x of document.querySelectorAll('#studio-panel button,#studio-panel input,#studio-panel select,#studio-panel textarea'))x.disabled=v}
function reset(){editing=null;$('lesson-form').reset();$('form-title').textContent='مسودة درس جديدة';$('lesson-cancel').hidden=true}
function btn(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
async function verify(){
 const {a,auth,instance}=await getClient(),u=auth.currentUser;
 if(!u)throw Error('denied');
 const r=await effectiveRole((await a.getIdTokenResult(u,true)).claims,u,instance);
 if(!['super_admin','teacher'].includes(r))throw Error('denied');
 if(user&&(user.uid!==u.uid||role!==r))throw Error('session changed');
 user=u;role=r;f=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');db=f.getFirestore(instance);
}
function clearPrivate(){reset();$('lesson-list').replaceChildren();$('studio-panel').hidden=true}
async function refresh(){
 const c=f.collection(db,'durusiTeacherLessons');
 const q=role==='super_admin'?f.query(c,f.limit(50)):f.query(c,f.where('teacherUid','==',user.uid),f.limit(50));
 const snap=await f.getDocsFromServer(q),list=$('lesson-list');list.replaceChildren();
 for(const doc of snap.docs){
  const d=doc.data(),row=document.createElement('article');row.className='draft-row';
  const h=document.createElement('h3');h.textContent=d.title;
  const p=document.createElement('p');p.textContent=d.subject+' · الصف '+new Intl.NumberFormat('ar-KW-u-nu-arab').format(d.grade)+' · '+d.unit+' · '+(labels[d.state]||'غير معروف');
  const s=document.createElement('p');s.textContent=d.summary;
  const controls=document.createElement('div');controls.className='toolbar';
  const transition=(state)=>run(async()=>f.updateDoc(f.doc(db,'durusiTeacherLessons',doc.id),{state,updatedAt:f.serverTimestamp()}));
  if(role==='teacher'&&['draft','rejected'].includes(d.state)){
   controls.append(btn('تعديل المسودة',()=>{editing=doc.id;for(const k of ['title','subject','grade','unit','summary'])$('lesson-'+k).value=d[k];$('form-title').textContent='تعديل المسودة';$('lesson-cancel').hidden=false;$('lesson-title').focus()}),btn('إرسال للمراجعة',()=>{if(confirm('إرسال الدرس للمدير؟'))transition('submitted')}));
  }
  if(role==='super_admin'&&d.state==='submitted'){controls.append(btn('اعتماد الوصف',()=>{if(confirm('اعتماد وصف الدرس فقط؟'))transition('approved')}),btn('إعادة للتعديل',()=>transition('rejected')))}
  row.append(h,p,s,controls);list.append(row);
 }
 if(!snap.docs.length)list.textContent='لا توجد مقترحات.';
 $('studio-title').textContent=role==='super_admin'?'مراجعة مقترحات المعلمين':'استوديو المعلم';
 $('studio-editor').hidden=role!=='teacher';$('studio-panel').hidden=false;
}
async function run(fn){if(busy)return;lock(true);try{await verify();await fn();await refresh();status('تم تحديث السجل من الخادم.')}catch(e){clearPrivate();status('تعذر تأكيد العملية أو انتهت الصلاحية. عد إلى الحساب للتحقق.')}finally{lock(false)}}
$('lesson-form').addEventListener('submit',e=>{e.preventDefault();if(role!=='teacher'||busy)return;const d={};for(const k of ['title','subject','unit','summary'])d[k]=$('lesson-'+k).value.trim();d.grade=Number($('lesson-grade').value);
 if(!d.title||!d.subject||!d.unit||d.title.length>120||d.subject.length>80||d.unit.length>100||d.summary.length>2000||!Number.isInteger(d.grade)||d.grade<6||d.grade>12){status('تحقق من حقول الدرس.');return}
 run(async()=>{const data={...d,state:'draft',updatedAt:f.serverTimestamp()};if(editing)await f.updateDoc(f.doc(db,'durusiTeacherLessons',editing),data);else await f.addDoc(f.collection(db,'durusiTeacherLessons'),{...data,teacherUid:user.uid,createdAt:f.serverTimestamp()});reset()});
});
$('lesson-cancel').onclick=reset;$('studio-refresh').onclick=()=>run(async()=>{});
$('studio-logout').onclick=async()=>{if(busy)return;lock(true);try{await logout();clearPrivate();location.replace('cloud-account.html')}catch(e){status('تعذر تسجيل الخروج.')}finally{lock(false)}};
run(async()=>{});
