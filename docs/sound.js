// Staccato pitch steps in Hz, with note lengths in milliseconds.
const cues={
 hover:[[1319,22],[1760,36]],
 click:[[659,26],[880,55]],
 menu:[[784,20],[1047,22],[1568,42]],
 open:[[784,36],[1047,42],[1319,88]],
 close:[[1047,34],[784,37],[523,74]]
}

export function soundPanel(music,pop){
 let context,master
 const levels={Music:Math.round(music.volume*100),Effect:25}
 const previous={...levels}

 function play(name,delay=0){
  if(!levels.Effect||!window.AudioContext)return
  try{
   if(!context){
    context=new AudioContext()
    master=context.createGain()
    master.gain.value=levels.Effect/100
    master.connect(context.destination)
   }
   if(context.state!=='running')context.resume().catch(()=>{})
   let t=context.currentTime+delay
   for(const [hz,ms] of cues[name]){
    const osc=context.createOscillator(),env=context.createGain()
    const end=t+ms/1000
    osc.type='square'
    osc.frequency.value=hz
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(name==='hover' ? .085 : .15,t+.003)
    env.gain.exponentialRampToValueAtTime(.012,end-.004)
    env.gain.linearRampToValueAtTime(0,end)
    osc.connect(env).connect(master)
    osc.start(t);osc.stop(end)
    t=end
   }
  }catch{/* Audio may be unavailable in a restricted browser. */}
 }

 let lastHover=-Infinity
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'||e.buttons)return
  const item=e.target.closest('#roster .mini,.album .print,.chapters .chapter,.posts button,#popover[data-mode=start] button')
  if(!item||item.contains(e.relatedTarget)||e.timeStamp-lastHover<55)return
  lastHover=e.timeStamp
  play('hover')
 })

 // Compare before and after the existing click handlers, including modal dialogs.
 const visible=()=>document.querySelectorAll('.floating:not([hidden]),dialog[open]').length
 let before,press
 document.addEventListener('pointerdown',e=>{press=e},true)
 document.addEventListener('click',()=>{before=visible()},true)
 window.addEventListener('click',e=>{
  if(!e.isTrusted||e.target.closest('.pager button,.turns .turn,input,button:disabled,#popover[data-mode=volume]'))return
  if(e.detail&&press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>6)return
  const menu=e.target.closest('nav button,#start,#launch button,#popover[data-mode=start] button')
  const change=visible()-before
  if(menu)play('menu')
  if(change)play(change>0?'open':'close',menu ? .085 : 0)
  else if(!menu)play('click')
 })
 document.querySelector('dialog').addEventListener('cancel',()=>play('close'))
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.repeat&&!document.querySelector('dialog[open]')&&
     !document.querySelector('#character').hidden&&pop.hidden)play('close')
 },true)

 const speaker='<path d="M2 9h4l6-5v16l-6-5H2z"/>'
 const waves='M15 8q4 4 0 8M18 4q7 8 0 16'
 const cross='M15 9l7 7m0-7-7 7'
 function row(name){
  const box=document.createElement('div')
  box.className='channel'
  box.innerHTML=`<label for="volume-${name}">${name}</label>
   <button type="button" aria-label="Mute ${name}"><svg aria-hidden="true" viewBox="0 0 24 24">${speaker}<path fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
   <input type="range" id="volume-${name}" min="0" max="100"><output for="volume-${name}"></output>`
  const slider=box.querySelector('input'),mute=box.querySelector('button')
  function render(){
   const value=levels[name]
   slider.value=value
   slider.setAttribute('aria-valuetext',value+'%')
   box.querySelector('output').textContent=value+'%'
   mute.setAttribute('aria-pressed',String(!value))
   mute.title=(value?'Mute ':'Unmute ')+name
   mute.querySelector('path:last-child').setAttribute('d',value?waves:cross)
  }
  function set(value){
   if(value)previous[name]=value
   levels[name]=value
   if(name==='Music')music.volume=value/100
   else if(master)master.gain.setTargetAtTime(value/100,context.currentTime,.004)
   render()
  }
  slider.oninput=()=>set(slider.valueAsNumber)
  if(name==='Effect')slider.onchange=()=>play('click')
  mute.onclick=()=>{
   set(levels[name]?0:previous[name])
   play('click')
  }
  render()
  return box
 }
 // Page sounds are triggered by navigation itself, before the button becomes disabled.
 return {
  showVolume:()=>pop.replaceChildren(row('Music'),row('Effect')),
  pageSound:()=>play('click')
 }
}
