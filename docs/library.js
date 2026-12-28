const perPage=6
const countText=(i,n)=>String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')
export function byWorld(stories){
 const groups=new Map()
 for(const entry of stories){
  const key=entry.world.trim()
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(entry)
 }
 return groups
}

// Each column is one paper page. Browser line breaking preserves Korean words,
// paragraph breaks and the actual glyph widths, including after font loading.
export function pageMetrics(width,scrollWidth,gap=24){
 const step=width+gap
 return {step,count:Math.max(1,Math.round((scrollWidth+gap)/step))}
}

export function library({pageSound,promptDetail,dlg,area,show,button,src,esc,img,getData}){
 let dispose=()=>{}
 function reset(){dispose();dispose=()=>{}}
 dlg.addEventListener('close',reset)

 function pager(surface,turn,back){
  const bar=document.createElement('div')
  bar.className='turns'
  area.append(bar)
  if(back)button(back.label,back.open,bar,'bevel return')
  const prev=button('Previous page',()=>turn(-1),bar,'bevel turn','')
  const output=document.createElement('output')
  output.setAttribute('aria-live','polite')
  bar.append(output)
  const next=button('Next page',()=>turn(1),bar,'bevel turn forward','')
  const keys=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)
   }
  }
  dlg.addEventListener('keydown',keys)
  let start
  surface.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
  surface.ontouchend=e=>{
   if(!start||e.touches.length||!window.getSelection()?.isCollapsed)return
   const {clientX:x,clientY:y}=e.changedTouches[0]
   const dx=x-start.clientX,dy=y-start.clientY
   if(Math.abs(dx)>Math.max(45,1.6*Math.abs(dy)))turn(dx>0?-1:1)
   start=null
  }
  dispose=()=>dlg.removeEventListener('keydown',keys)
  return (i,n)=>{
   output.textContent=countText(i,n)
   prev.disabled=i===0
   next.disabled=i===n-1
  }
 }

 function contents(selected){
  reset()
  const entries=getData().stories,groups=byWorld(entries)
  show('Story',`<section class="story-index">
   <div class="index-cover"><img src="nocturne/story.png?v=3" alt=""><h2>${groups.has('')?'Story':'Contents'}</h2><img src="nocturne/divider.png" alt=""></div>
   <div class="chapters"></div>
  </section>`)
  const list=area.querySelector('.chapters')
  if(!entries.length)list.textContent='No stories yet.'
  for(const [world,items] of groups){
   const group=document.createElement('section')
   group.innerHTML='<h3>'+img('nocturne/crescent.png')+esc(world||'Contents')+'</h3>'
   list.append(group)
   items.forEach((entry,i)=>{
    const b=button(entry.title,()=>read(entry),group,'chapter',
     '<span>'+String(i+1).padStart(2,'0')+'</span><b lang="ko">'+esc(entry.title)+'</b><i></i>')
    if(entry===selected)b.focus()
   })
  }
 }

 function read(entry){
  reset()
  show(entry.world?'Story / '+entry.world:'Story',`<section class="storybook">
   <div class="frontispiece"><img alt=""></div>
   <img class="bookmark" src="nocturne/bookmark.png" alt="">
   <img class="bottle" src="nocturne/ink.png?v=3" alt=""><img class="inkpot" src="nocturne/quill.png?v=3" alt="">
   <div class="manuscript" lang="ko" tabindex="0">
    <h2>${esc(entry.title)}</h2>
    <p dir="auto">${esc(entry.text)}</p>
   </div>
  </section>`)
  const book=area.querySelector('.storybook'),paper=book.querySelector('.manuscript')
  const illustration=book.querySelector('.frontispiece img')
  const fallback='art/palace.webp'
  illustration.addEventListener('error',()=>{illustration.src=fallback},{once:true})
  illustration.src=typeof entry.pic==='string'&&entry.pic.trim()?src(entry):fallback
  let page=0,step=0,count=1
  const update=pager(book,delta=>{
   if(page+delta<0||page+delta>=count)return
   page+=delta
   pageSound()
   paint()
   if(book.getBoundingClientRect().top<area.getBoundingClientRect().top){
    area.scrollTop=Math.max(0,paper.getBoundingClientRect().top-area.getBoundingClientRect().top+area.scrollTop-14)
   }
  },{label:'Contents',open:()=>contents(entry)})
  function paint(){
   paper.scrollLeft=page*step
   update(page,count)
  }
  function measure(){
   if(!paper.isConnected||!dlg.open||!paper.clientWidth)return
   const metrics=pageMetrics(paper.getBoundingClientRect().width,paper.scrollWidth)
   if(metrics.count!==count)page=Math.min(metrics.count-1,Math.floor(page*metrics.count/count))
   ;({step,count}=metrics)
   paint()
  }
  const observer=new ResizeObserver(measure)
  observer.observe(paper)
  const off=dispose
  dispose=()=>{off();observer.disconnect()}
  measure()
  paper.focus({preventScroll:true})
  document.fonts.ready.then(measure)
 }

 function collection(page,posts){
  reset()
  const images=posts?getData().posts:getData().gallery
  show(posts?'Prompts':'Gallery','<div class="grid '+(posts?'posts':'album')+'"></div>')
  const grid=area.querySelector('.grid')
  if(!images.length){grid.textContent='No images yet.';return}
  const pages=Math.ceil(images.length/perPage)
  function paint(){
   grid.replaceChildren()
   images.slice(page*perPage,(page+1)*perPage).forEach((entry,i)=>{
    button(entry.title,()=>posts?promptDetail(entry,page):view(page*perPage+i),grid,posts?'':'print',img(src(entry))+'<span>'+esc(entry.title)+'</span>')
   })
   update(page,pages);area.scrollTop=0
  }
  const update=pages===1?()=>{}:pager(grid,delta=>{
   if(page+delta>=0&&page+delta<pages){page+=delta;pageSound();paint()}
  })
  paint()
 }

 function view(i){
  reset()
  const images=getData().gallery
  show('Gallery','<figure class="enlarged"><img alt=""><figcaption></figcaption></figure>')
  const figure=area.querySelector('.enlarged')
  const update=pager(figure,delta=>{
   if(i+delta>=0&&i+delta<images.length){i+=delta;pageSound();paint()}
  },{label:'Gallery',open:()=>gallery(Math.floor(i/perPage))})
  function paint(){
   const item=images[i],photo=figure.querySelector('img')
   photo.src=src(item);photo.alt=item.title
   figure.querySelector('figcaption').textContent=item.title
   update(i,images.length);area.scrollTop=0
  }
  paint()
 }
 function gallery(page=0){collection(page,false)}
 return {story:()=>contents(),gallery,prompts:(page=0)=>collection(page,true),reset}
}
