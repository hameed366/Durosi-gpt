// Fail closed before loading Firebase SDK or making any network request.
export function validDedicatedConfig(config,projectId){
 return typeof projectId==='string' && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)
 && projectId!=='durusi-8ad89' && !!config && config.projectId===projectId
 && config.authDomain===projectId+'.firebaseapp.com'
 && typeof config.apiKey==='string' && config.apiKey.length>20
 && typeof config.appId==='string' && /^1:\d+:web:[a-f0-9]+$/i.test(config.appId);
}
