// Presentation only. Never authorize server operations using client-side checks.
const roles=Object.freeze({super_admin:'المدير العام',teacher:'المعلم',student:'الطالب',guardian:'ولي الأمر'});
export function readRole(claims){
 const r=claims?.durusiRole;
 return typeof r==='string'&&Object.hasOwn(roles,r)?r:null;
}
export const roleLabel=r=>Object.hasOwn(roles,r)?roles[r]:'حساب تجريبي بلا صلاحية محددة';
