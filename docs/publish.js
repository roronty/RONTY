import {remember,restore,forget} from './remember.js'
import {editArchive} from './admin.js?v=6'
import {hosted,contentURL} from './github.js'

const $=s=>document.querySelector(s)
const form=$('form'),input=$('#token'),connect=$('form .row button'),notice=$('form output')
const logout=$('#logout')
const connectedPage=hosted&&location.pathname==='/RONTY/admin.html'&&window.top===window.self

const keep=$('#remember'),clear=$('#forget')
const channel=connectedPage&&'BroadcastChannel' in window?new BroadcastChannel('ronty-night-admin'):null
if(channel)channel.onmessage=event=>{
 if(event.data==='logout')location.replace('./admin.html')
}
async function leave(){
 try{
  await forget()
  channel?.postMessage('logout')
 }catch{
  alert('저장된 로그인 삭제를 확인할 수 없습니다. 브라우저에서 이 사이트의 데이터를 지워 주세요.')
 }
 location.replace('./admin.html')
}
logout.onclick=clear.onclick=leave
window.addEventListener('pagehide',()=>{
 input.value=''
 $('#archive').replaceChildren()
})
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})

function escapeText(value){
 const el=document.createElement('span')
 el.textContent=value
 return el.innerHTML
}
function source({pic}){
 return pic.startsWith('photos/')||pic.startsWith('data:image/')?pic:'art/'+pic+'.webp'
}
function base64(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result.split(',')[1])
  reader.onerror=()=>reject(Error('파일을 읽지 못했습니다.'))
  reader.readAsDataURL(file)
 })
}

// Read the version and content together so a stale tab cannot overwrite newer work.
async function readRevision(headers){
 const options={headers,credentials:'omit',redirect:'error',cache:'no-store'}
 const response=await fetch(contentURL+'?ref=main',options)
 if(!response.ok)throw Error('최신 내용을 불러오지 못했습니다. 저장소 접근 권한을 확인하세요.')
 const file=await response.json()
 const sha=file.sha
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('파일 버전을 확인할 수 없습니다.')
 if(file.encoding==='base64'){
  const bytes=Uint8Array.from(atob(file.content),char=>char.charCodeAt(0))
  return {sha,data:JSON.parse(new TextDecoder().decode(bytes))}
 }
 // For files over 1 MiB the Contents API omits the body.
 const blob=await fetch('https://api.github.com/repos/roronty/RONTY/git/blobs/'+sha,{
  ...options,headers:{...headers,Accept:'application/vnd.github.raw+json'}
 })
 if(!blob.ok)throw Error('이미지를 포함한 콘텐츠를 불러오지 못했습니다.')
 return {sha,data:await blob.json()}
}

async function openEditor(token,persist){
 if(!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw Error('Fine-grained token을 확인하세요.')
 const headers={Authorization:'Bearer '+token}
 const account=await fetch('https://api.github.com/user',{headers,credentials:'omit',redirect:'error',cache:'no-store'})
 if(account.status===401)await forget().catch(()=>{})
 if(!account.ok)throw Error('GitHub 인증에 실패했습니다. 토큰과 만료일을 확인하세요.')
 if((await account.json()).id!==361605040)throw Error('저장소 소유자 계정으로 연결하세요.')
 let {data,sha}=await readRevision(headers)
 if(persist!==undefined){
  try{await (persist?remember(token):forget())}
  catch{alert('브라우저 저장소를 사용할 수 없어 로그인 유지 설정을 변경하지 못했습니다.')}
 }

 async function publish(text){
  if(text.includes(token))throw Error('본문에 토큰이 포함되어 있습니다. 삭제하고 다시 저장하세요.')
  const file=new Blob([text],{type:'application/json'})
  if(file.size>24*1024*1024)throw Error('파일이 24 MB를 넘었습니다. 이미지 용량을 줄여 주세요.')
  const content=await base64(file)
  const res=await fetch(contentURL,{
   method:'PUT',credentials:'omit',redirect:'error',
   headers:{...headers,'Content-Type':'application/json'},
   body:JSON.stringify({message:'Update RONTY HOUSE content',branch:'main',sha,content})
  })
  if(res.status===409||res.status===422)throw Error('파일이 변경되었거나 저장이 거절됐습니다. 편집 내용을 복사하고 최신 버전으로 다시 연결하세요.')
  if(res.status===401)await forget().catch(()=>{})
  if(res.status===401||res.status===403||res.status===404)throw Error('저장 권한을 확인하세요. RONTY의 Contents 쓰기 권한이 필요합니다.')
  if(!res.ok)throw Error('저장에 실패했습니다. GitHub 연결을 확인하세요.')
  const result=await res.json()
  sha=result.content.sha
  if('BroadcastChannel' in window){
   const channel=new BroadcastChannel('ronty-night-house')
   channel.postMessage('published')
   channel.close()
  }
 }
 $('#login').hidden=true
 logout.hidden=$('#workspace').hidden=false
 editArchive({data,src:source,esc:escapeText,publish,
  show:(_,html)=>{$('#archive').innerHTML=html}
 })
 $('article').scrollTop=0
}

if(connectedPage){
 clear.hidden=true
 form.onsubmit=async event=>{
  event.preventDefault()
  if(connect.disabled)return
  const token=input.value.trim()
  input.value=''
  input.disabled=connect.disabled=true
  notice.textContent='연결 중…'
  try{await openEditor(token,keep.checked)}
  catch(error){notice.textContent=error.message}
  finally{input.disabled=connect.disabled=false}
 }
 async function resume(){
  try{
   const token=await restore()
   if(!token)return
   notice.textContent='저장된 로그인 확인 중…'
   await openEditor(token)
  }catch{
   notice.textContent='자동 연결에 실패했습니다. 네트워크와 토큰 만료일을 확인해 주세요.'
   clear.hidden=false
  }finally{input.disabled=connect.disabled=false}
 }
 resume()
}else{
 notice.textContent='공식 관리자 주소에서만 연결할 수 있습니다.'
}
