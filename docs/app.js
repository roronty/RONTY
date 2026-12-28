import {hosted,publicContent} from './github.js'
import {editArchive} from './admin.js?v=6'
import {setupCharacter} from './character.js'
import {library} from './library.js?v=9'

import {music} from './music.js?v=7'
const $=s=>document.querySelector(s), art=k=>'art/'+k+'.webp',img=(p,alt='')=>'<img alt="'+esc(alt)+'" src="'+esc(p)+'">',esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labels=['Home','Profile','Characters','Prompts','Story','Gallery']
const desktop=$('#desktop'), pop=$('#popover'),dlg=$('dialog'),area=$('article'),tasks=$('#tasks')
let data,timer,z=5,windows=[]
const src=p=>p.pic.startsWith('photos/')||p.pic.startsWith('data:image/')?p.pic:art(p.pic)
function button(label,fn,parent,cls='',html=esc(label)){
 const b=document.createElement('button');b.type='button';b.className=cls;b.title=label;b.ariaLabel=label;b.innerHTML=html;b.onclick=fn;parent.append(b);return b
}
function toast(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',2300)}
function show(title,html){
 closePop();$('dialog strong').textContent=title;area.innerHTML=html;area.scrollTop=0
 if(!dlg.open)dlg.showModal()
}
$('dialog header button').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
function closePop(){pop.hidden=true;$('#start').setAttribute('aria-expanded','false')}
function popup(mode,right=false){
 if(!pop.hidden&&pop.dataset.mode===mode){closePop();return false}
 pop.dataset.mode=mode;pop.innerHTML='';pop.hidden=false;pop.className=right?'right':'';return true
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#popover,footer'))closePop()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop()})
function topWin(w){w.hidden=false;w.style.zIndex=++z}
function reset(w){for(const k of ['left','top','right','bottom'])w.style[k]='';topWin(w)}
let previous=[]
function drawPortraits(){
 const pool=data.people.map((_,index)=>index)
 const selection=[]
 while(selection.length<3&&pool.length){
  const n=Math.floor(Math.random()*pool.length)
  selection.push(pool.splice(n,1)[0])
 }
 // Avoid showing the exact same group twice in a row.
 if(selection.length&&selection.every(i=>previous.includes(i))){
  if(pool.length)selection[0]=pool[Math.floor(Math.random()*pool.length)]
  else if(selection.length>1&&selection.every((i,n)=>i===previous[n]))selection.push(selection.shift())
 }
 previous=selection
 windows.filter(w=>w!==player).forEach(w=>w.remove())
 windows=selection.map((index,slot)=>{
  const p=data.people[index]
  const w=win(p.en+'.png','w'+slot,true)
  button(p.en+' profile',()=>person.open(index),w,'photo',img(src(p),p.en))
  return w
 })
 windows.push(player)
}
function home(){
 drawPortraits()
 if(!$('#character').hidden)person.hide()
 dlg.close();closePop();windows.forEach(reset)
 windows.filter(w=>w!==player).forEach(w=>{
  const small=desktop.clientHeight>desktop.clientWidth||desktop.clientWidth<901
  w.style.translate=(Math.random()-.5)*(small?3:desktop.clientWidth*.005)+'px '+(Math.random()-.5)*(small?4:desktop.clientHeight*.008)+'px'
 })
}
function win(title,id,action){
 const w=document.createElement('section');w.className='win floating '+id;w.setAttribute('aria-label',title)
 w.innerHTML='<header><strong>'+(action?img('nocturne/heart.png'):'♫ ')+esc(title)+'</strong></header>'
 const h=w.firstChild
 button('Close',()=>{w.hidden=true;if(id==="player")audio.pause()},h,'ctrl','×')
 attach(w)
 desktop.append(w);return w
}
function attach(w){
 const h=w.querySelector('header')
 w.bringFront=()=>topWin(w)
 w.onpointerdown=()=>topWin(w)
 let drag=null
 h.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag=[e.clientX-w.offsetLeft,e.clientY-w.offsetTop];h.setPointerCapture(e.pointerId)
 }
 h.onpointermove=e=>{
  if(!drag)return
  w.style.translate='none'
  w.style.bottom=w.style.right='auto';w.style.left=Math.max(0,Math.min(e.clientX-drag[0],desktop.clientWidth-w.offsetWidth))+'px'
  w.style.top=Math.max(0,Math.min(e.clientY-drag[1],desktop.clientHeight-w.offsetHeight))+'px'
 }
 h.onlostpointercapture=()=>drag=null

}
const player=win('Music Player','player'),audio=music(player,toast)
function render(){
 document.title='RONTY HOUSE'
 home()
 audio.setTracks(data.tracks)
}
window.addEventListener('resize',()=>{
 clock()
 for(const w of [...windows,$('#character')]){
  if(w.style.left)w.style.bottom=w.style.left=w.style.top=w.style.right=''
 }
})
function clock(){
 const d=new Date(),pad=n=>String(n).padStart(2,'0'),date=pad(d.getMonth()+1)+'.'+pad(d.getDate()),time=pad(d.getHours())+':'+pad(d.getMinutes())
 $('#clock span').textContent=date+' '+['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()]
 $('time').textContent=time;$('#date').textContent=(desktop.clientWidth>660?date+' ':'')+time
}
clock();setInterval(clock,1000)
async function copy(s,b){
 try{await navigator.clipboard.writeText(s)}
 catch{
  const f=document.createElement('textarea');f.value=s
  ;(dlg.open?area:document.body).append(f)
  f.readOnly=true;f.style.cssText='position:fixed;top:0;opacity:0;font-size:16px'
  f.select();f.setSelectionRange(0,s.length)
  try{if(!document.execCommand('copy'))return false}catch{return false}finally{f.remove()}
 }
 if(!b)return true
 let old=b.innerHTML;b.disabled=true;b.textContent='Copied!';setTimeout(()=>{b.innerHTML=old;b.disabled=false},1200)
}
function promptDetail(p,page){
 resetLibrary()
 show('Prompts',`<div class="post-heading">
   <h2>${esc(p.title)}</h2>
   <div class="post-actions"></div>
  </div>
  <div class="post-detail">
   ${img(src(p),p.title)}
   <div class="post-paper">
    <div class="post-text" tabindex="0" role="region" aria-label="프롬프트 본문"><div>${esc(p.prompt)}</div></div>
    <button class="post-up" aria-label="본문 위로">▲</button>
    <input class="post-scroll" type="range" min="0" value="0" aria-label="본문 스크롤 위치">
    <button class="post-down" aria-label="본문 아래로">▼</button>
   </div>
  </div>`)
 button('COPY',e=>copy(p.prompt,e.currentTarget),$('.post-actions'),'bevel')
 button('ALL PROMPT',()=>prompts(page),$('.post-actions'),'bevel')
 const body=$('.post-text'),up=$('.post-up'),down=$('.post-down'),bar=$('.post-scroll')
 function update(){
  const limit=body.scrollHeight-body.clientHeight
  up.hidden=down.hidden=bar.hidden=limit<=1
  bar.max=limit
  bar.value=body.scrollTop
  up.disabled=body.scrollTop<=0
  down.disabled=body.scrollTop>=limit-1
 }
 bar.oninput=()=>{body.scrollTop=Number(bar.value)}
 up.onclick=()=>body.scrollBy(0,-72)
 down.onclick=()=>body.scrollBy(0,72)
 body.onscroll=update
 const observer=new ResizeObserver(()=>{
  if(!body.isConnected)return observer.disconnect()
  update()
 })
 observer.observe(body)
 observer.observe(body.firstChild)
 update()
}
function profile(){
 show('Profile',`<section class="calling-card">
   <div class="keepsake">${img(src({pic:data.profilePic}))}</div>
   <div class="introduction" tabindex="0">
    <h2>${esc(data.owner)}</h2>
    <p dir="auto">${esc(data.bio)}</p>
   </div>
   <img class="pearl-bow" src="nocturne/ribbon.png" alt="">
   <img class="post" src="nocturne/letter.png?v=3" alt="">
   <img class="tea" src="nocturne/tea.png" alt="">
 </section>`)
}
const {story,gallery,prompts,reset:resetLibrary}=library({promptDetail,dlg,area,show,button,src,esc,img,getData:()=>data})
const actions=[home,profile,()=>person.open(),()=>prompts(),story,()=>gallery()]
const person=setupCharacter({people:()=>data.people,button,source:src,closePop,attach,copy,toast})
labels.forEach((t,i)=>button(t,actions[i],$('nav'),'shortcut',img('nocturne/'+t.toLowerCase()+'.png?v=3')+'<span>'+t+'</span>'))
$('#start').onclick=()=>{
 if(!popup('start'))return
 $('#start').setAttribute('aria-expanded','true')
 labels.forEach((t,i)=>button(t,actions[i],pop,'',img('nocturne/'+t.toLowerCase()+'.png?v=3')+t))
 button('Music Player',()=>{reset(player);closePop()},pop,'','♫　Music Player')
 button('Admin',manage,pop,'','⚙　Admin')
}
;['folder','star','story','letter','music'].forEach((k,i)=>button(['Characters','Gallery','Story','Profile','Music Player'][i], [actions[2],()=>gallery(),story,profile,()=>{closePop();reset(player)}][i],$('#launch'),'',img('nocturne/'+k+'.png?v=3')))
$('#sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2z"/><path d="M15 8q4 4 0 8M18 4q7 8 0 16" style="fill:none;stroke:currentColor;stroke-width:2"/></svg>'
$('#network').innerHTML='<svg viewBox="0 0 24 24"><path d="M1 8Q12-2 23 8l-2 2Q12 2 3 10zm4 4q7-7 14 0l-2 2q-5-5-10 0zm4 4q3-4 6 0l-3 4z"/></svg>'
$('#sound').onclick=()=>{if(popup('volume',true)){
 pop.innerHTML='<label>Volume <output></output><input type="range" min="0" max="100"></label>'
 const v=$('#popover input');v.value=audio.volume*100;v.oninput=()=>{audio.volume=v.value/100;$('#popover output').textContent=v.value+'%'};v.oninput()
}}
$('#network').onclick=()=>{closePop();toast(navigator.onLine?'Connected':'Offline')}
$('#date').onclick=()=>{if(popup('date',true))pop.textContent=new Date().toLocaleString('en-US',{dateStyle:'full',timeStyle:'short'})}
$('#admin').onclick=manage
const local=['127.0.0.1','localhost'].includes(location.hostname)
if(local&&location.hash){
 sessionStorage.setItem('ronty-night:admin',location.hash.slice(1))
 history.replaceState(null,'',location.pathname)
}
function manage(){
 if(hosted){
  location.assign('./admin.html')
  return
 }
 editDraft()
}
function editDraft(){
 if(!data)return
 const key=local?sessionStorage.getItem('ronty-night:admin'):null
 if(local&&!key)return show('Admin','<p>실행 창의 관리자 주소로 접속해 주세요.</p>')
 editArchive({data,esc,src,show,key,done:draft=>{
  data=draft
  render()
  if(local)return toast('이 컴퓨터에 저장했습니다.')
  show('Admin / Publish','<p>현재 탭에만 적용했습니다. 공개하려면 내려받은 파일 이름이 <b>content.json</b>인지 확인하고 아래 GitHub 화면에 올려 주세요.</p><p>기존 파일을 교체한 뒤 <b>Commit changes</b>를 눌러야 반영됩니다. 저장소 쓰기 권한이 필요합니다.</p><a class="bevel" target="_blank" rel="noopener" href="https://github.com/roronty/RONTY/upload/main/docs">GitHub에서 게시하기 ↗</a>')
 }})
}
async function load(){
 desktop.inert=true
 $('footer').inert=true
 try{
  data=await publicContent(local)
  render()
  desktop.inert=$('footer').inert=false
  if(params.get('draft')==='1')editDraft()
  else if(params.get('admin')==='1')manage()
 }catch{
  show('RONTY HOUSE','<p>콘텐츠를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>')
 }
}
const params=new URLSearchParams(location.search)
if(hosted&&params.get('admin')==='1')location.replace('./admin.html')
else{
 load()
 if(hosted&&params.get('draft')!=='1'){
  if('BroadcastChannel' in window){
   const channel=new BroadcastChannel('ronty-night-house')
   channel.onmessage=event=>{if(event.data==='published')load()}
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)load()})
 }
}
