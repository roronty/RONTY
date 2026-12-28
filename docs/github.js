// The public homepage can read the latest revision while Pages is rebuilding.
export const contentURL='https://api.github.com/repos/roronty/RONTY/contents/docs/content.json'
export const hosted=location.origin==='https://roronty.github.io'&&location.pathname.startsWith('/RONTY/')

async function latest(signal){
 const response=await fetch(contentURL+'?ref=main',{
  cache:'no-store',redirect:'error',credentials:'omit',signal,
  headers:{Accept:'application/vnd.github.raw+json'}
 })
 if(!response.ok)throw Error('GitHub에서 최신 글을 읽지 못했습니다. 잠시 후 다시 시도해 주세요.')
 const data=await response.json()
 if(!Array.isArray(data.people)||!Array.isArray(data.posts)||!Array.isArray(data.tracks))throw Error('content.json 형식을 확인해 주세요.')
 return data
}

export async function publicContent(local){
 if(hosted){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),3000)
  try{return await latest(controller.signal)}
  catch{/* Rate limit or connectivity problem: use the deployed snapshot. */}
  finally{clearTimeout(timeout)}
 }
 const response=await fetch(local?'./api/content':'./content.json',{cache:'no-store'})
 if(!response.ok)throw Error()
 return response.json()
}
