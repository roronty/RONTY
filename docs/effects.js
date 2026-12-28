// 단위는 CSS 픽셀, 초, 불투명도 0~1. 범위는 [최소, 최대].
const settings = {
 global:{
  enabled:true, // 전체 효과
  mobile:0.5, // 모바일 입자 밀도 배율
  fps:16, // 배경 초당 갱신 횟수
  dpr:2, // 고해상도 렌더링 배율 상한
  speed:1, // 전체 애니메이션 속도
  colors:['#ff2d95','#ff79c6','#ffb4de','#fff0fa','#ebc7ff'], // 배경 입자 색상
  core:'#fff0fa', // 별 중심색
  halo:'#ff1493' // 네온 후광색
 },
 outer:{
  enabled:true, // 프레임 밖 배경
  density:1, // 외부 밀도
  hearts:9, // 기준 화면 하트 수
  sparks:5 // 동시 스파클 상한
 },
 inner:{
  enabled:true, // 데스크톱 안쪽 배경
  density:0.65, // 내부 밀도
  hearts:5, // 기준 화면 하트 수 (내부 밀도 적용 전)
  sparks:3 // 동시 스파클 상한
 },
 dust:{
  enabled:true, // 마우스 별가루
  max:40, // 동시 표시 상한
  colors:['#ff1493','#ff2d95','#ff46ad','#ff79c6','#fff0fa'], // 별가루 색상
  weights:[50,35,15], // 도트, 십자, 스파클 생성 비율
  size:[2,8], // 기본 크기
  large:10, // 큰 스파클 크기
  alpha:[.68,1], // 밝기
  glow:[3,8], // 후광 반경
  power:.8, // 후광 강도
  gap:[6,12], // 이동 거리당 생성 간격
  life:[.4,.9], // 입자 수명
  speed:[9,36], // 뒤로 퍼지는 초당 거리
  gravity:112 // 아래 방향 가속도
 },
 stars:{
  enabled:true, // 픽셀 별
  count:38, // 백만 제곱픽셀당 개수
  max:260, // 영역당 개수 상한
  size:[3,7], // 최대 점등 시 크기
  alpha:[.25,.85], // 밝기 범위
  glow:[1,4], // 후광 반경
  power:.62, // 후광 강도
  period:[1.2,3], // 한 주기
  rest:[.3,1.1], // 가끔 쉬는 시간
  frames:[0,1,2,3,2,0] // 희미한 점부터 밝은 십자까지
 },
 sparks:{
  enabled:true, // 랜덤 십자 스파클
  size:[8,22], // 최대 세로 크기
  alpha:[.45,1], // 밝기 범위
  glow:[3,10], // 후광 반경
  power:.95, // 후광 강도
  interval:[.4,1.5], // 생성 간격
  life:[.5,1], // 한 번의 지속 시간
  frames:[1,2,3,4,5,3,2,0] // 점, 작은 십자, 긴 십자, 섬광, 소멸
 },
 float:{
  enabled:true, // 부유 입자
  count:18, // 백만 제곱픽셀당 개수
  max:130, // 영역당 개수 상한
  size:[1,3], // 도트 크기
  alpha:[.15,.5], // 밝기 범위
  glow:[2,5], // 후광 반경
  power:.52, // 후광 강도
  speed:[3,10] // 초당 이동 거리
 },
 hearts:{
  enabled:true, // 고정 하트
  max:24, // 영역당 개수 상한
  size:[10,18], // 하트 너비
  colors:['#ff248f','#ff91cf','#fff0fa'], // 본체, 하이라이트, 광점
  halo:'#ff006e', // 바깥 후광
  alpha:[.82,1], // 기본, 점등 불투명도
  glow:[5,18], // 후광 범위
  power:1, // 후광 강도
  life:[.36,.46], // 반짝임 전체 시간
  rest:[1.5,4], // 점멸 사이 휴지 시간
  patterns:[[.14,1,.2,.14],[.14,1,.2,.9],[.14,.55,.2,1]] // 단발, 두 번, 약하게 시작하는 두 번
 }
}

const {global:g,stars,sparks,float,hearts,dust}=settings
const random=([a,b])=>a+Math.random()*(b-a)
const round=Math.round
const pick=a=>a[Math.floor(Math.random()*a.length)]
const mix=([a,b],f)=>a+(b-a)*f
const frame=(list,f)=>list[Math.min(list.length-1,Math.floor(f*list.length))]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const house=document.querySelector('#house')
const wall=document.querySelector('.wall')
const dialog=document.querySelector('#dialog')

// 작은 스프라이트만 캐시한다. 광원과 본체를 분리해 윤곽을 선명하게 유지한다.
const cache=new Map()
function sprite(key,w,h,paint){
 if(!cache.has(key)){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'))
  cache.set(key,c)
 }
 return cache.get(key)
}
function stamp(ctx,img,x,y,alpha){
 ctx.globalAlpha=Math.min(1,alpha)
 ctx.drawImage(img,round(x-img.width/2),round(y-img.height/2))
}
function glow(ctx,p,r,a,color=g.halo){
 r=round(r)
 if(!r||!a)return
 const img=sprite('halo'+color+r,r*2,r*2,c=>{
  const light=c.createRadialGradient(r,r,0,r,r,r)
  light.addColorStop(0,color)
  light.addColorStop(.45,color+'77')
  light.addColorStop(1,color+'00')
  c.fillStyle=light;c.fillRect(0,0,r*2,r*2)
 })
 stamp(ctx,img,p.x,p.y,a)
}
function pixel(ctx,p,size,shape,alpha,power){
 const n=Math.max(1,round(size))
 const img=sprite([shape,n,p.color].join('/'),n,n,c=>{
  c.fillStyle=p.color
  if(shape===1){c.fillRect(0,0,n,n);return}
  const mid=Math.floor(n/2),thick=n%2?1:2
  const arm=shape>=4?Math.floor(n*.17):0
  c.fillRect(n-mid-1,0,thick,n)
  c.fillRect(arm,n-mid-1,n-arm*2,thick)
  const radius=shape===5?Math.floor(n*.23):shape===4?Math.floor(n*.14):0
  for(let y=-radius;y<=radius;y++){
   const d=radius-Math.abs(y)
   c.fillStyle=d>1?'#ffb4de':p.color
   c.fillRect(n-mid-1-d,mid+y,thick+2*d,1)
  }
  c.fillStyle=g.core
  c.fillRect(n-mid-1,n-mid-1,thick,thick)
  if(shape===5&&n>=9){
   c.fillRect(mid-1,mid,3,1);c.fillRect(mid,mid-2,1,5)
  }
 })
 glow(ctx,p,p.glow,alpha*power)
 stamp(ctx,img,p.x,p.y,alpha)
}
function drawStar(ctx,p,t){
 if(t>=p.next){
  p.start=p.next
  p.next=p.start+p.period+(Math.random()<.25?random(stars.rest):0)
 }
 const f=reduced.matches?2:frame(stars.frames,Math.min(1,(t-p.start)/p.period))
 pixel(ctx,p,f<2?2:f===2?Math.max(3,p.size-2):p.size,f<2?1:2,mix(stars.alpha,f/3),stars.power)
}
function drawFloat(ctx,p,t,dt){
 const angle=p.angle+.5*Math.sin(t*.9+p.phase)+.3*Math.sin(t*1.7)
 p.x+=Math.cos(angle)*dt*p.speed
 p.y+=Math.sin(angle)*dt*p.speed
 pixel(ctx,p,p.size,1,mix(float.alpha,.5+.5*Math.sin(t*p.rate+p.phase)),float.power)
}
function drawSpark(ctx,p,t){
 const f=frame(sparks.frames,(t-p.start)/p.life)
 if(f)pixel(ctx,p,[0,2,4,p.size*.55,p.size*.86,p.size][f],f,mix(sparks.alpha,f/5),sparks.power*f/5)
}

const mask=['011000110','123101221','132111121','121111111','011111110','001111100','000111000','000010000']
function drawHeart(ctx,p,t){
 if(t>=p.next){
  p.start=t;p.life=random(hearts.life)
  p.pattern=hearts.patterns[pick([0,1,1,1,2])]||hearts.patterns[0]
  p.next=t+p.life+random(hearts.rest)
 }
 const age=t-p.start
 const light=age>=0&&age<p.life?frame(p.pattern,age/p.life):.14
 const w=p.size,h=round(w*8/9)
 const img=sprite('heart'+w,w,h,c=>{
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='0')return
   c.fillStyle=hearts.colors[v-1]
   c.fillRect(round(x*w/9),round(y*h/8),round((x+1)*w/9)-round(x*w/9),round((y+1)*h/8)-round(y*h/8))
  }))
 })
 glow(ctx,p,w/2+mix(hearts.glow,light),light*hearts.power,hearts.halo)
 glow(ctx,p,w*.8,light*hearts.power)
 stamp(ctx,img,p.x,p.y,mix(hearts.alpha,light))
}

function layer(name,parent,z){
 const c=document.createElement('canvas')
 c.dataset.fx=name
 c.setAttribute('aria-hidden','true')
 c.style.cssText='pointer-events:none;position:'+(parent===wall?'absolute':'fixed')+';left:0;top:0;z-index:'+z
 parent.prepend(c)
 return c.getContext('2d')
}
function fit(ctx,w,h){
 const c=ctx.canvas,d=Math.min(devicePixelRatio,g.dpr)
 c.style.width=w+'px';c.style.height=h+'px'
 c.width=round(w*d);c.height=round(h*d)
 ctx.setTransform(d,0,0,d,0,0)
 ctx.imageSmoothingEnabled=false
}
const area=r=>r.w*r.h
const within=(p,r,pad=0)=>p.x>=r.x-pad&&p.y>=r.y-pad&&p.x<r.x+r.w+pad&&p.y<r.y+r.h+pad
function field(ctx,config,regions,small,blocked){
 const inner=config===settings.inner
 const total=regions.reduce((a,r)=>a+area(r),0)
 const density=config.density*(small?g.mobile:1)
 const scale=total/1e6*density
 const count=type=>type.enabled?Math.min(type.max,round(type.count*scale)):0
 function position(margin=0){
  let k=Math.random()*total
  const r=regions.find(r=>(k-=area(r))<0)||regions.at(-1)
  const coord=(x,w)=>x+w/2+(Math.random()-.5)*Math.max(0,w-2*margin)
  return {x:coord(r.x,r.w),y:coord(r.y,r.h)}
 }
 const points=(type,n)=>Array.from({length:n},()=>({
  ...position(),size:round(random(type.size)),glow:random(type.glow),color:pick(g.colors)
 }))
 const fixed=points(stars,count(stars))
 for(const p of fixed){
  p.period=random(stars.period);p.start=-Math.random()*p.period;p.next=p.start+p.period
 }
 const floating=points(float,count(float))
 for(const p of floating)Object.assign(p,{speed:random(float.speed),angle:Math.random()*6.28,phase:Math.random()*6.28,rate:random([.6,1.7])})
 const gems=[],flashes=[]
 const minimum=inner&&config.hearts*scale>0?1:0
 const n=hearts.enabled?Math.min(small?2:hearts.max,Math.max(minimum,round(config.hearts*scale))):0
 for(let i=0;i<n;i++){
  for(let j=0;j<100;j++){
   const p=position(14)
   if(blocked.some(r=>within(p,r,12))||gems.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<85))continue
   gems.push({...p,size:round(random(hearts.size)),start:-1,next:random([.05,3])})
   break
  }
 }
 const limit=Math.min(config.sparks,small?1:Infinity,Math.ceil(scale*5))
 const delay=()=>random(sparks.interval)/Math.min(1,Math.sqrt(scale))
 let next=delay()*Math.random(),last=0
 return t=>{
  const dt=t-last;last=t
  ctx.clearRect(0,0,innerWidth,innerHeight)
  if(!inner){
   ctx.save();ctx.beginPath()
   for(const r of regions)ctx.rect(r.x,r.y,r.w,r.h)
   ctx.clip()
  }
  if(!reduced.matches)for(const p of floating){
   if(!regions.some(r=>within(p,r)))Object.assign(p,position())
   drawFloat(ctx,p,t,dt)
  }
  for(const p of fixed)drawStar(ctx,p,t)
  for(const p of gems)drawHeart(ctx,p,t)
  if(!reduced.matches&&sparks.enabled){
   if(t>=next&&flashes.length<limit){
    const p=points(sparks,1)[0]
    flashes.push({...p,start:t,life:random(sparks.life)})
    next=t+delay()
   }
   for(let i=flashes.length-1;i>=0;i--){
    const p=flashes[i]
    if(t-p.start>=p.life)flashes.splice(i,1)
    else drawSpark(ctx,p,t)
   }
  }
  if(!inner)ctx.restore()
 }
}

function trail(ctx){
 const particles=[]
 let previous,carry=0
 function reset(){previous=null;carry=0}
 function move(e){
  if(e.pointerType!=='mouse'||reduced.matches||document.hidden)return
  const x=e.clientX,y=e.clientY,old=previous
  previous={x,y,time:e.timeStamp}
  if(!old||e.timeStamp-old.time>180)return
  const dx=x-old.x,dy=y-old.y,d=Math.hypot(dx,dy)
  if(!d||!dust.max)return
  const gap=Math.max(1,mix(dust.gap,Math.min(1,d/Math.max(1,e.timeStamp-old.time)/3)))
  const [a,b,c]=dust.weights
  for(let s=Math.max(0,gap-carry,d-8*gap);s<d;s+=gap){
   const roll=Math.random()*(a+b+c),shape=roll<a?1:roll<a+b?2:5
   const speed=random(dust.speed),offset=(s-7)/d
   if(particles.length>=dust.max)particles.shift()
   particles.push({x:old.x+dx*offset,y:old.y+dy*offset,
    vx:-speed*dx/d+random([-23,23]),vy:-speed*dy/d+random([-22,12]),
    size:shape===5?dust.large:shape===2?random([4,dust.size[1]]):random([dust.size[0],4]),
    color:pick(dust.colors),shape,life:random(dust.life),age:0,glow:random(dust.glow),
    alpha:random(dust.alpha),flash:Math.random()<.3})
  }
  carry=(carry+d)%gap
 }
 window.addEventListener('pointermove',move,{passive:true,capture:true})
 window.addEventListener('blur',reset)
 document.documentElement.addEventListener('pointerleave',reset)
 return (dt,clear=false)=>{
  if(clear){particles.length=0;reset()}
  if(!particles.length&&!clear)return
  ctx.clearRect(0,0,innerWidth,innerHeight)
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i]
   p.age+=dt
   if(p.age>=p.life){particles.splice(i,1);continue}
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dust.gravity*dt
   if(previous&&Math.hypot(previous.x-p.x,previous.y-p.y)<6)continue
   const f=p.age/p.life,k=1-Math.floor(f*4)/4
   const flash=p.flash&&f>.44&&f<.56
   pixel(ctx,p,p.size*k,k<=.5?1:p.shape,flash?1:p.alpha*(1-f*f),flash?1:dust.power)
  }
 }
}

// Sample the transparent gaps around Luna only when the sprite size changes.
function mascotStars(){
 const panel=document.querySelector('#character')
 const image=panel.querySelector('.mascot')
 const canvas=panel.querySelector('.mascot-stars')
 const ctx=canvas.getContext('2d')
 let width=0,height=0,mask,next=0,last=0
 const points=[]
 return t=>{
  if(reduced.matches||panel.hidden||!image.naturalWidth){
   if(points.length)ctx.clearRect(0,0,width,height)
   points.length=0
   return
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w<12||h<12)return
  if(width!==w||height!==h||t<last){
   width=w;height=h
   fit(ctx,w,h)
   const sample=document.createElement('canvas')
   sample.width=w;sample.height=h
   const c=sample.getContext('2d')
   const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight)
   const iw=image.naturalWidth*scale,ih=image.naturalHeight*scale
   c.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih)
   mask=c.getImageData(0,0,w,h).data
   points.length=0;next=t
  }
  last=t
  ctx.clearRect(0,0,w,h)
  if(t>=next){
   next=t+random([.13,.28])
   for(let i=0;i<45;i++){
    const x=round(random([4,w-5])),y=round(random([4,h-5]))
    if(mask[(y*w+x)*4+3]>12||points.some(p=>Math.hypot(x-p.x,y-p.y)<12))continue
    points.push({x,y,start:t,life:random([.85,1.55]),size:random([5,10]),
     color:pick(dust.colors.slice(0,4)),glow:random(dust.glow)})
    break
   }
  }
  for(let i=points.length-1;i>=0;i--){
   const p=points[i],age=(t-p.start)/p.life
   if(age>=1){points.splice(i,1);continue}
   const light=Math.sin(Math.PI*age)
   pixel(ctx,p,Math.max(2,p.size*light),light<.5?1:light<.85?2:5,light,dust.power)
  }
 }
}

function mount(){
 const drawMascot=mascotStars()
 const outer=layer('outer',document.body,-1)
 const inner=layer('inner',wall,0)
 house.style.isolation='isolate'
 const cursor=layer('dust',document.body,3)
 const drawDust=dust.enabled?trail(cursor):()=>{}
 // 모달은 브라우저 최상위 레이어이므로 같은 캔버스를 옮긴다.
 const place=()=> (dialog.open?dialog:document.body).append(cursor.canvas)
 new MutationObserver(place).observe(dialog,{attributes:true,attributeFilter:['open']})
 place()
 let id,previous=0,t=0,lastPaint=-1,fields=[],dirty=true
 function layout(){
  dirty=false;t=0;lastPaint=-1
  const w=innerWidth,h=innerHeight,box=house.getBoundingClientRect(),desk=wall.getBoundingClientRect()
  const small=matchMedia('(max-width:700px),(max-height:540px),(pointer:coarse)').matches
  const left=Math.floor(box.left),right=Math.ceil(box.right),top=Math.floor(box.top),bottom=Math.ceil(box.bottom)
  const bands=[{x:0,y:0,w,h:top},{x:0,y:bottom,w,h:h-bottom},
   {x:0,y:top,w:left,h:bottom-top},{x:right,y:top,w:w-right,h:bottom-top}].filter(r=>r.w>=12&&r.h>=12)
  const rect=(el,offset={x:0,y:0})=>{
   const r=el.getBoundingClientRect()
   return {x:r.x-offset.x,y:r.y-offset.y,w:r.width,h:r.height}
  }
  fields=[]
  fit(outer,bands.length?w:0,bands.length?h:0)
  fit(inner,desk.width,desk.height)
  fit(cursor,w,h)
  if(settings.outer.enabled&&bands.length){
   const avoid=Array.from(document.querySelectorAll('.house-title img,#start img'),el=>rect(el))
   fields.push(field(outer,settings.outer,bands,small,avoid))
  }
  if(settings.inner.enabled){
   const avoid=Array.from(document.querySelectorAll('#desktop .floating,#clock,#clock img,nav,.wall img:not([class^=star])'),el=>rect(el,desk)).filter(r=>r.w&&r.h)
   fields.push(field(inner,settings.inner,[{x:0,y:0,w:desk.width,h:desk.height}],small,avoid))
  }
  drawDust(0,true)
 }
 function tick(now){
  id=0
  if(document.hidden)return
  if(dirty)layout()
  const dt=previous?Math.min(.1,(now-previous)/1000)*g.speed:0
  previous=now;t+=dt
  if(t-lastPaint>=1/g.fps){
   for(const paint of fields)paint(t)
   drawMascot(t)
   lastPaint=t
  }
  if(!reduced.matches){drawDust(dt);id=requestAnimationFrame(tick)}
 }
 function resize(){
  dirty=true
  if(!id&&!document.hidden)id=requestAnimationFrame(tick)
 }
 const observer=new ResizeObserver(resize)
 observer.observe(house);observer.observe(wall)
 if(!wall.parentElement.querySelector('.w0')){
  const ready=new MutationObserver(()=>{if(document.querySelector('.w0')){ready.disconnect();resize()}})
  ready.observe(wall.parentElement,{childList:true})
 }
 window.addEventListener('resize',resize)
 reduced.addEventListener('change',resize)
 document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(id);id=0;previous=0;drawDust(0,true)
  if(!document.hidden)id=requestAnimationFrame(tick)
 })
 resize()
}
if(g.enabled&&wall&&!wall.querySelector('[data-fx]'))mount()
