const fields=[['look','appearance'],['dress','outfit'],['etc','other']]
const sheets='<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M1 1h10v3H9V3H3v6h1v2H1zM5 5h10v10H5zm2 2v6h6V7z"/></svg>'
const tick='<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M1 8h2v2h2v2h2v-2h2V8h2V6h2V4h2v4h-2v2h-2v2H9v2H5v-1H3v-2H1z"/></svg>'
export function setupCharacter({pageSound,people,button,source,closePop,attach,copy,toast}){
 const panel=document.querySelector('#character')
 const $=s=>panel.querySelector(s)
 const roster=$('#roster'), back=$('.pager button'), forward=$('.pager button:last-child')
 let selected=0,page=0,opener
 const hide=()=>{
  if(panel.hidden)return
  panel.hidden=true
  if(opener?.isConnected)opener.focus({preventScroll:true})
 }
 const close=button('Close',hide,$('header'),'ctrl','×')
 attach(panel)
 function list(){
  const total=Math.ceil(people().length/10)
  page=Math.max(0,Math.min(total-1,page))
  roster.replaceChildren()
  people().slice(page*10,page*10+10).forEach((p,k)=>{
   const idx=page*10+k
   const b=button(p.en,()=>choose(idx),roster,'mini','<img alt="">')
   b.firstChild.src=source(p)
   b.setAttribute('aria-pressed',idx===selected)
  })
  $('.pager output').textContent=String(page+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')
  back.disabled=!page;forward.disabled=page===total-1
 }
 back.onclick=()=>{page--;pageSound();list()}
 forward.onclick=()=>{page++;pageSound();list()}
 function copyButton(parent,label,text,all=false){
  const caption=all?'Copy all':''
  let timer
  const b=button(label,async()=>{
   if(!await copy(text)){
    toast('Could not copy. Select the text to copy manually.')
    return
   }
   toast(all?'All prompts copied!':'Prompt copied!')
   clearTimeout(timer)
   b.innerHTML=tick+caption
   timer=setTimeout(()=>{b.innerHTML=sheets+caption},1400)
  },parent,'bevel clip',sheets+caption)
  b.disabled=!text.trim()
 }
 function choose(i){
  selected=i
  const p=people()[i]
  $('.portrait').ariaLabel=p.en
  $('header span').textContent='Characters  /  '+p.en
  $('.nameplate span').textContent=p.en
  $('.nameplate span').title=p.en
  $('.words').textContent=p.info
  $('.words').scrollTop=0
  const pic=$('.painting')
  pic.src=({hajin:'art/painting0.webp',rona:'art/painting1.webp'})[p.pic]||source(p)
  $('.prompt-fields').replaceChildren(...fields.map(([key,name])=>{
   const row=document.createElement('div')
   row.className='prompt-row'
   const block=document.createElement('div')
   block.textContent=p[key]||''
   block.className='tags'
   block.tabIndex=0
   const icon=document.createElement('img'),label=document.createElement('span')
   icon.alt=''
   icon.src='nocturne/'+({look:'face',dress:'dress',etc:'ribbon'})[key]+'.png'
   label.className='item-name'
   label.textContent=({look:'Appearance',dress:'Outfit',etc:'Other'})[key]
   row.append(icon,label,block)
   copyButton(row,'Copy '+name,block.textContent)
   return row
  }))
  const combined=fields.map(([key])=>(p[key]||'').replace(/^[,\s]+|[,\s]+$/g,'')).filter(Boolean).join(', ')
  $('.copy-bar').replaceChildren()
  copyButton($('.copy-bar'),'Copy all',combined,true)
  for(const [n,b] of Array.from(roster.children).entries())b.setAttribute('aria-pressed',page*10+n===i)
 }
 function open(i=selected){
  closePop()
  if(panel.hidden){
   opener=document.activeElement
   panel.hidden=false
   panel.style.left=panel.style.top=''
  }
  panel.bringFront()
  if(!people()[i])i=0
  page=Math.floor(i/10)
  list();choose(i)
  close.focus({preventScroll:true})
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog').open&&document.querySelector('#popover').hidden)hide()
 })
 return {open,hide}
}
