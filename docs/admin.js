export function videoId(value){
 try{
  const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value)
  const host=url.hostname.replace(/^www\./,'')
  const [,route,id]=url.pathname.split('/')
  let video
  if(host==='youtu.be')video=route
  if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
   if(route==='watch')video=url.searchParams.get('v')
   else if(['embed','shorts','live'].includes(route))video=id
  }
  return /^[\w-]{11}$/.test(video||'')?video:null
 }catch{return null}
}

async function upload(file){
 if(file.size>15000000)throw Error('Choose a file under 15 MB.')
 const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas')
 const scale=Math.min(1,1300/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*scale))
 canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 return canvas.toDataURL('image/webp',.89)
}

export function editArchive({data,esc,src,show,key,publish,done}){
 const draft=structuredClone(data)
 const links=Array.from({length:5},(_,i)=>draft.tracks[i]?'https://youtu.be/'+draft.tracks[i]:'')
 const index={people:0,posts:0,stories:0,gallery:0}
 const uploads=new Map()
 let section='posts',busy=false
 show('Admin / Archive editor','<div class="editor"><div class="tabs"></div><div class="editor-body"></div><div id="savebar"><button class="bevel save">Save changes</button><output role="status"></output></div></div>')
 const root=document.querySelector('.editor'),body=root.querySelector('.editor-body')
 root.querySelector('.save').textContent=publish?'저장 및 게시':key?'변경 사항 저장':'미리보기 및 파일 저장'
 if(!key&&!publish)root.insertAdjacentHTML('afterbegin','<p>여기서는 초안을 편집합니다. GitHub에서 저장소 소유자가 게시해야 공개됩니다.</p>')
 const out=root.querySelector('output'),tabs=root.querySelector('.tabs')
 const sections={posts:'Prompts',tracks:'Music Player',people:'Characters',profile:'Profile',stories:'Story',gallery:'Gallery'}
 const action=(name,click,parent,disabled=false)=>{
  const b=document.createElement('button')
  b.type='button';b.className='bevel';b.textContent=name;b.disabled=disabled;b.onclick=click;parent.append(b)
  return b
 }
 const row=()=>{const r=document.createElement('div');r.className='row';body.append(r);return r}
 function imagePicker(item,key='pic'){
  const story=section==='stories'
  const imageRow=row()
  imageRow.innerHTML='<img class="preview" alt="Preview"><label>이미지 변경<input type="file" accept="image/webp,image/png,image/jpeg"></label>'
  const preview=imageRow.querySelector('img')
  if(story){
   imageRow.classList.add('story-image')
   const frame=document.createElement('span')
   preview.replaceWith(frame)
   frame.append(preview)
   imageRow.querySelector('label').firstChild.textContent='가로 배너 이미지 선택 (선택 사항)'
   preview.alt='스토리 가로 배너 미리보기'
   action('기본 이미지로 되돌리기',()=>{
    uploads.delete(item)
    delete item.pic
    draw()
   },imageRow)
  }
  const previewFile=file=>{
   const url=URL.createObjectURL(file)
   preview.hidden=false
   preview.onload=preview.onerror=()=>URL.revokeObjectURL(url)
   preview.src=url
  }
  if(uploads.has(item))previewFile(uploads.get(item))
  else if(item[key]||story)preview.src=src({pic:item[key]||'palace'})
  else preview.hidden=true
  imageRow.querySelector('input').onchange=e=>{
   const file=e.target.files[0]
   if(file?.size>15000000){out.textContent='Choose a file under 15 MB.';e.target.value='';return}
   if(file){delete item.study;uploads.set(item,file);previewFile(file)}
  }
 }
 function draw(){
  out.textContent=''
  tabs.replaceChildren();body.replaceChildren()
  for(const [key,t] of Object.entries(sections))action(t,()=>{section=key;draw()},tabs,key===section)
  const items=draft[section],isPerson=section==='people'
  const field=(obj,k,label,multi=false)=>{
   const l=document.createElement('label'),input=document.createElement(multi?'textarea':'input')
   l.textContent=label;input.name=k;input.value=obj[k]??''
   input.maxLength=({prompt:12000,text:300000,world:80,title:section==='posts'?40:100})[k]??(multi?5000:40)
   input.oninput=()=>{
    obj[k]=input.value
    if(k==='en')obj.name=input.value
    if(obj.study)delete obj.study
    if(k==='en'||k==='title')body.querySelector('select').selectedOptions[0].textContent=input.value
   }
   l.append(input);body.append(l);return input
  }
  if(section==='tracks'){
   body.innerHTML='<p>재생할 유튜브 링크를 순서대로 입력하세요. 최대 5곡이며 빈칸은 제외합니다.</p>'
   links.forEach((link,i)=>{
    const label=document.createElement('label')
    label.textContent='YouTube '+(i+1)
    const input=document.createElement('input')
    input.value=link
    input.inputMode='url'
    input.placeholder='https://youtu.be/…'
    input.oninput=()=>{links[i]=input.value.trim();input.setCustomValidity('')}
    label.append(input)
    body.append(label)
   })
   return
  }
  if(section==='profile'){
   imagePicker(draft,'profilePic')
   action('Use default photo',()=>{draft.profilePic='cat';uploads.delete(draft);draw()},row())
   field(draft,'owner','Display name');field(draft,'bio','About me',true);return}
  const kind={people:'character',posts:'post',stories:'story',gallery:'image'}[section]
  const i=index[section],item=items[i],bar=row()
  if(item){
   const list=document.createElement('select')
   list.ariaLabel='Select '+kind
   list.innerHTML=items.map((p,j)=>'<option value="'+j+'">'+(j+1)+'. '+esc(isPerson?p.en:((p.world?p.world+' / ':'')+p.title))+'</option>').join('')
   list.value=i;list.onchange=()=>{index[section]=+list.value;draw()};bar.append(list)
  }
  action(section==='posts'?'추가':'Add '+kind,()=>{
   const next=section==='stories'?{world:item?.world||'',title:'',text:''}:
    section==='gallery'?{title:'',pic:''}:isPerson?{name:'New',en:'New',info:'',pic:'moon',look:'',dress:'',etc:'',bg:''}:{title:'New post',pic:'moon',prompt:''}
   items.push(next);index[section]=items.length-1;draw()
  },bar,section==='posts'&&items.length>=200)
  if(!item)return
  action(section==='posts'?'삭제':'Remove',()=>{
   if(!confirm('초안에서 선택한 항목을 삭제할까요?'))return
   items.splice(i,1);uploads.delete(item);index[section]=Math.max(0,i-1);draw()
  },bar,isPerson&&items.length===1)
  if(isPerson&&items.some(p=>p.study)&&items.some(p=>!p.study))action('Clear studies',()=>{
   if(!confirm('Remove all unedited Study portraits from the draft?'))return
   draft.people=items.filter(p=>!p.study);index.people=0;draw()
  },bar)
  if(section!=='posts'){
   const order=row()
   for(const [caption,n] of [['Move up',i-1],['Move down',i+1],['Move to front',0]]){
    action(caption,()=>{items.splice(i,1);items.splice(n,0,item);index[section]=n;draw()},order,n<0||n>=items.length||n===i)
   }
   if(isPerson)order.insertAdjacentHTML('beforeend','<small>HOME을 누를 때마다 캐릭터 3명을 무작위로 표시합니다.</small>')
  }
  if(section==='stories'){
   const world=field(item,'world','World (optional)')
   const names=document.createElement('datalist')
   names.id='worlds'
   for(const value of new Set(items.map(s=>s.world.trim()).filter(Boolean)))names.append(new Option(value,value))
   world.setAttribute('list',names.id);body.append(names)
   body.insertAdjacentHTML('beforeend','<small>Choose an existing world or type a new name. Leave blank for a standalone story.</small>')
   field(item,'title','Story title')
   imagePicker(item)
   field(item,'text','Story',true).rows=10
   return
  }
  imagePicker(item)
  if(section==='gallery'){field(item,'title','Image title');return}
  if(isPerson){
   field(item,'en','Name')
   field(item,'info','Dialogue',true)
   field(item,'look','Appearance prompt',true)
   field(item,'dress','Outfit prompt',true)
   field(item,'etc','Other prompt',true)
  }else{
   field(item,'title','제목');field(item,'prompt','프롬프트 본문',true)
  }
 }
 draw()
 root.querySelector('.save').onclick=async()=>{
  if(busy)return
  const bad=links.findIndex(link=>link&&!videoId(link))
  if(bad!==-1){
   section='tracks';draw()
   const input=body.querySelectorAll('input')[bad]
   input.setCustomValidity('유효한 유튜브 영상 링크를 입력해 주세요.')
   input.reportValidity()
   return
  }
  draft.tracks=links.filter(Boolean).map(videoId)
  for(const s of draft.stories)s.world=s.world.trim()
  const invalidStory=draft.stories.findIndex(s=>!s.title.trim())
  const invalidImage=draft.gallery.findIndex(p=>!p.title.trim()||(!p.pic&&!uploads.has(p)))
  if(invalidStory>=0||invalidImage>=0){
   section=invalidStory>=0?'stories':'gallery';index[section]=invalidStory>=0?invalidStory:invalidImage
   draw();out.textContent=invalidStory>=0?'Enter a story title.':'Choose an image and enter its title.';return
  }
  if(!draft.owner.trim()||draft.people.some(p=>!p.en.trim())||draft.posts.some(p=>!p.title.trim()||!p.prompt.trim())){
   out.textContent='이름, 제목, 프롬프트 본문을 확인해 주세요.';return
  }
  busy=true;root.inert=true;out.textContent='저장 중…'
  try{
   for(const [item,file] of uploads){item[item===draft?'profilePic':'pic']=await upload(file);uploads.delete(item)}
   const body=JSON.stringify(draft,null,2)+'\n'
   if(publish){
    await publish(body)
    out.textContent='저장 완료 · 홈페이지를 새로 열면 확인할 수 있어요.'
    return
   }
   if(key){
    const res=await fetch('./api/content',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body})
    if(!res.ok)throw Error('저장하지 못했습니다. 관리자 주소와 파일 크기를 확인해 주세요.')
   }else{
    const file=new Blob([body],{type:'application/json'})
    if(file.size>24*1024*1024)throw Error('24 MB를 넘었습니다. 이미지 용량을 줄여 주세요.')
    const link=document.createElement('a')
    link.download='content.json'
    link.href=URL.createObjectURL(file)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   }
   done(draft)
  }catch(err){out.textContent=err.message}finally{busy=false;root.inert=false}
 }
}
