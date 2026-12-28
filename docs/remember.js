// Browser-profile convenience only. Same-origin scripts can also use the key.
function record(mode,operation){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('ronty-night-house-admin',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('session')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   try{
    const tx=db.transaction('session',mode)
    const result=operation(tx.objectStore('session'))
    tx.oncomplete=()=>resolve(result.result)
    tx.onabort=()=>reject(tx.error)
   }catch(error){reject(error)}
   finally{db.close()}
  }
 })
}

export function forget(){
 return record('readwrite',store=>store.delete('owner'))
}

export async function remember(token){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(token))
 await record('readwrite',store=>store.put({key,iv,data},'owner'))
}

export async function restore(){
 const saved=await record('readonly',store=>store.get('owner'))
 if(!saved)return null
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:saved.iv},saved.key,saved.data)
 return new TextDecoder().decode(bytes)
}
