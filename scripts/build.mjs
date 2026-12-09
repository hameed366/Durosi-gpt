import fs from 'node:fs/promises';
import path from 'node:path';
const root=new URL('../',import.meta.url);
const dest=new URL('dist/',root);
await fs.rm(dest,{recursive:true,force:true});
await fs.cp(new URL('www/',root),dest,{recursive:true});
for(const name of ['index.html','manifest.json','sw.js','cloud-account.html','cloud-client.mjs','cloud-roles.mjs','admin.html','admin.css','admin.mjs','cloud-membership.mjs','workspace.html','workspace.mjs','lesson-studio.html','lesson-studio.mjs']){
 if(!(await fs.stat(new URL(name,dest))).size)throw Error('Missing build output: '+name);
}
console.log('Built static Durusi web source for release verification');
