// Ordinary roles are read from the server; never authorize operations with UI state.
import {readRole} from './cloud-roles.mjs';
export async function effectiveRole(claims,user,instance){
 if(claims?.email_verified!==true)return null;
 if(readRole(claims)==='super_admin')return 'super_admin';
 try{
  const api=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  const snap=await api.getDocFromServer(api.doc(api.getFirestore(instance),'durusiMembers',user.uid));
  const m=snap.exists()?snap.data():null;
  return m?.active===true&&['teacher','student','guardian'].includes(m.role)?m.role:null;
 }catch(_){return null}
}
