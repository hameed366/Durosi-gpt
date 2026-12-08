import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,setDoc,getDoc,getDocs,query,limit,where,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const projectId='demo-durusi-rules';
assert.match(process.env.FIRESTORE_EMULATOR_HOST||'',/^(localhost|127\.0\.0\.1):\d+$/,'Local emulator is mandatory');
const env=await initializeTestEnvironment({projectId,firestore:{rules:fs.readFileSync(new URL('../docs/firestore-pilot.rules',import.meta.url),'utf8')}});
try{
 await env.clearFirestore();
 const db=(uid,role,verified=true)=>env.authenticatedContext(uid,{durusiRole:role,email_verified:verified}).firestore();
 const owner=db('owner','super_admin'),teacher=db('teacher','teacher'),student=db('student','student'),guardian=db('guardian','guardian'),other=db('other','student'),unverified=db('unverified','super_admin',false),unassigned=db('unassigned','unknown'),anon=env.unauthenticatedContext().firestore();
 const ref=d=>doc(d,'durusiAdminDrafts','one');
 const draft={title:'درس تجريبي',subject:'رياضيات',grade:8,state:'draft',createdBy:'owner',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 await assertSucceeds(setDoc(ref(owner),draft));
 await assertSucceeds(getDoc(ref(owner)));
 await assertSucceeds(getDocs(query(collection(owner,'durusiAdminDrafts'),limit(50))));
 await assertFails(getDocs(collection(owner,'durusiAdminDrafts')));
 await assertFails(getDocs(query(collection(owner,'durusiAdminDrafts'),limit(51))));
 for(const d of [teacher,student,guardian,other,unverified,unassigned,anon]){
  await assertFails(getDoc(ref(d)));
  await assertFails(getDocs(query(collection(d,'durusiAdminDrafts'),limit(50))));
  await assertFails(setDoc(doc(d,'durusiAdminDrafts','forbidden'),draft));
  await assertFails(updateDoc(ref(d),{title:'ممنوع',updatedAt:serverTimestamp()}));
 }
 await assertSucceeds(updateDoc(ref(owner),{state:'archived',updatedAt:serverTimestamp()}));
 await assertFails(deleteDoc(ref(owner)));
 for(const data of [{...draft,grade:99},{...draft,state:'published'},{...draft,createdBy:'student'},{...draft,role:'super_admin'},{...draft,title:''}]){
  await assertFails(setDoc(doc(owner,'durusiAdminDrafts','invalid'),data));
 }
 await assertFails(updateDoc(ref(owner),{createdBy:'student',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(ref(owner),{state:'published',updatedAt:serverTimestamp()}));
 const membership=d=>doc(d,'durusiMembers','student');
 const grant={role:'student',active:true,createdBy:'owner',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 await assertFails(setDoc(membership(student),grant));
 await assertFails(setDoc(doc(owner,'durusiMembers','owner'),grant));
 await assertFails(setDoc(doc(owner,'durusiMembers','elevated'),{...grant,role:'super_admin'}));
 await assertFails(setDoc(doc(owner,'durusiMembers','retired'),{...grant,role:'guardian'}));
 await assertFails(setDoc(doc(owner,'durusiMembers','unexpected'),{...grant,email:'fixture@example.invalid'}));
 await assertFails(setDoc(doc(owner,'durusiMembers','bad uid'),grant));
 await assertFails(setDoc(doc(owner,'durusiMembers','inactive'),{...grant,active:false}));
 await assertSucceeds(setDoc(membership(owner),grant));
 await assertSucceeds(getDoc(membership(student)));
 await assertSucceeds(getDocs(query(collection(owner,'durusiMembers'),limit(50))));
 await assertFails(getDocs(collection(owner,'durusiMembers')));
 for(const d of [teacher,guardian,other,unverified,anon])await assertFails(getDoc(membership(d)));
 for(const d of [teacher,student,guardian,other,unverified,anon]){
  await assertFails(getDocs(query(collection(d,'durusiMembers'),limit(50))));
  await assertFails(updateDoc(membership(d),{role:'teacher',updatedAt:serverTimestamp()}));
 }
 await assertFails(updateDoc(membership(owner),{role:'super_admin',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(membership(owner),{role:'guardian',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(membership(owner),{createdBy:'student',updatedAt:serverTimestamp()}));
 await assertFails(deleteDoc(membership(owner)));
 await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'durusiPilotProfiles','student'),{displayName:'Fixture'}));
 await assertSucceeds(getDoc(doc(student,'durusiPilotProfiles','student')));
 await assertSucceeds(updateDoc(membership(owner),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(getDoc(doc(student,'durusiPilotProfiles','student')));
 await assertSucceeds(getDoc(membership(student)));
 await assertSucceeds(updateDoc(membership(owner),{active:true,role:'teacher',updatedAt:serverTimestamp()}));
 await assertSucceeds(getDoc(doc(student,'durusiPilotProfiles','student')));
 const noClaim=env.authenticatedContext('student',{email_verified:true}).firestore();
 await assertSucceeds(getDoc(doc(noClaim,'durusiPilotProfiles','student')));
 for(const d of [other,teacher,guardian,owner,anon])await assertFails(getDoc(doc(d,'durusiPilotProfiles','student')));
 await assertFails(setDoc(doc(student,'durusiPilotProfiles','student'),{role:'super_admin'}));
 await assertFails(setDoc(doc(owner,'students','any'),{name:'Forbidden'}));
 // Retired roles in existing records and claims must not authorize access.
 await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore();
  await setDoc(doc(d,'durusiMembers','guardian'),{role:'guardian',active:true,createdBy:'owner',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  await setDoc(doc(d,'durusiPilotProfiles','guardian'),{displayName:'Retired fixture'});
 });
 await assertFails(getDoc(doc(guardian,'durusiPilotProfiles','guardian')));
 await assertSucceeds(getDoc(doc(owner,'durusiMembers','guardian')));
 // Explicit teacher/student links expose only the relationship metadata, not profiles or grades.
 await assertSucceeds(updateDoc(membership(owner),{role:'student',updatedAt:serverTimestamp()}));
 await assertSucceeds(setDoc(doc(owner,'durusiMembers','teacher'),{...grant,role:'teacher'}));
 const link=d=>doc(d,'durusiAssignments','teacher~student');
 const assignment={teacherUid:'teacher',studentUid:'student',active:true,createdBy:'owner',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 await assertFails(setDoc(link(teacher),assignment));
 await assertFails(setDoc(doc(owner,'durusiAssignments','wrong'),assignment));
 await assertFails(setDoc(doc(owner,'durusiAssignments','teacher~other'),{...assignment,studentUid:'other'}));
 await assertSucceeds(setDoc(link(owner),assignment));
 await assertSucceeds(getDoc(link(teacher)));
 await assertSucceeds(getDoc(link(student)));
 await assertSucceeds(getDocs(query(collection(teacher,'durusiAssignments'),where('teacherUid','==','teacher'),where('active','==',true),limit(50))));
 await assertSucceeds(getDocs(query(collection(student,'durusiAssignments'),where('studentUid','==','student'),where('active','==',true),limit(50))));
 await assertFails(getDocs(query(collection(teacher,'durusiAssignments'),limit(50))));
 await assertFails(getDocs(query(collection(student,'durusiAssignments'),where('studentUid','==','student'),limit(50))));
 for(const d of [other,guardian,anon,unverified])await assertFails(getDoc(link(d)));
 await assertFails(updateDoc(link(teacher),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(getDoc(doc(teacher,'durusiPilotProfiles','student')));
 await assertSucceeds(updateDoc(link(owner),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(getDoc(link(student)));
 await assertSucceeds(updateDoc(doc(owner,'durusiMembers','teacher'),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(link(owner),{active:true,updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(doc(owner,'durusiMembers','teacher'),{active:true,updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(link(owner),{active:true,updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(doc(owner,'durusiMembers','teacher'),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(getDoc(link(teacher)));
 await assertFails(deleteDoc(link(owner)));
 console.log('PASS: Firestore rule tests on local demo emulator only');
}finally{await env.cleanup()}
