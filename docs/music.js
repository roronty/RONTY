let api
function youtube(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!api)api=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://www.youtube.com/iframe_api'
  window.onYouTubeIframeAPIReady=()=>resolve(window.YT)
  script.onerror=()=>{api=null;reject(Error())}
  document.head.append(script)
 })
 return api
}
export function music(win,toast){
 const $=selector=>win.querySelector(selector)
 const box=document.createElement('div')
 box.className='music'
 box.append(document.querySelector('#controls').content.cloneNode(true))
 win.append(box)
 // Keep the API mount separate from the desktop and its draggable controls.
 const playback=document.createElement('div')
 playback.hidden=true
 document.body.append(playback)
 const song=$('#song'),seek=$('#seek'),play=$('#play'),hint=$('.hint')
 const playIcon=play.innerHTML
 const heights=[60,85,100,70,52,40,60,75,95,65,24,70,40,17,26,45]
 for(const [i,height] of heights.entries()){
  const bar=document.createElement('b')
  bar.style.height=height+'%'
  bar.style.animationDelay=-i*.17+'s'
  $('.wave').append(bar)
 }
 let player,tracks=[],at=0,volume=.25,ready=false,version=0
 let pending=false,playing=false,timer
 const fmt=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')
 function progress(position,duration){
  seek.disabled=!duration
  seek.max=duration
  seek.value=position
  seek.style.setProperty('--p',(duration?100*position/duration:0)+'%')
  $('.times span').textContent=fmt(position)
  $('.times span:last-child').textContent=fmt(duration)
 }
 function tick(){
  if(ready)progress(player.getCurrentTime()||0,player.getDuration()||0)
 }
 function state(active){
  clearInterval(timer)
  playing=active
  win.classList.toggle('playing',active)
  play.innerHTML=active?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>':playIcon
  play.ariaLabel=active?'Pause':'Play'
  if(active){
   pending=false
   hint.textContent=''
   tick()
   timer=setInterval(tick,500)
  }
 }
 function fitTitle(){
  song.classList.remove('scroll')
  if(song.scrollWidth>song.parentElement.clientWidth){
   song.style.setProperty('--speed',Math.max(8,song.scrollWidth/35)+'s')
   song.classList.add('scroll')
  }
 }
 document.fonts.load('8pt Galmuri9').then(fitTitle,fitTitle)
 new ResizeObserver(fitTitle).observe($('.ticker'))
 function title(text){
  if(song.textContent===text)return
  song.textContent=song.title=text
  fitTitle()
 }
 function sync(){
  const video=player.getVideoData?.()
  if(video?.video_id===tracks[at]&&video.title)title(video.title)
 }
 function favorite(value){
  $('#like').textContent=value?'♥':'♡'
  $('#like').setAttribute('aria-pressed',value)
 }
 const on=id=>$(id).getAttribute('aria-pressed')==='true'
 $('#like').onclick=()=>{
  favorite(!on('#like'))
  try{localStorage.setItem('ronty-night:heart:'+tracks[at],on('#like')?'1':'0')}catch{}
 }
 function describe(){
  const id=tracks[at],v=++version
  progress(0,0)
  hint.textContent=''
  favorite(false)
  try{favorite(localStorage.getItem('ronty-night:heart:'+id)==='1')}catch{}
  title('YouTube · '+(at+1)+' / '+tracks.length)
  const url='https://www.youtube.com/watch?v='+id
  fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url))
   .then(res=>res.ok?res.json():null).then(data=>{
    if(v===version&&data?.title)title(data.title)
   }).catch(()=>{})
 }
 function requestPlay(){
  if(!ready||win.hidden)return
  pending=true
  if(volume>0&&player.isMuted?.())player.unMute()
  player.playVideo()
 }
 function pause(){
  pending=false
  if(ready)player.pauseVideo()
  state(false)
  hint.textContent=''
 }
 // A blocked attempt stays pending until playback starts or the visitor cancels it.
 function firstInteraction(e){
  if(!pending||!e.isTrusted||e.target.closest('#admin,.player .ctrl,#play,#prev,#next'))return
  requestPlay()
 }
 document.addEventListener('click',firstInteraction,true)
 document.addEventListener('keydown',e=>{
  if(!e.repeat&&['Enter',' '].includes(e.key))firstInteraction(e)
 },true)
 function move(direction,auto=false){
  if(!ready)return
  if(auto&&on('#repeat')){player.seekTo(0,true);requestPlay();return}
  if(on('#shuffle')&&tracks.length>1&&direction>0)direction=1+Math.floor(Math.random()*(tracks.length-1))
  at=(at+direction+tracks.length)%tracks.length
  state(false)
  describe()
  pending=true
  player.loadVideoById(tracks[at])
 }
 $('#prev').onclick=()=>move(-1)
 $('#next').onclick=()=>move(1)
 play.onclick=()=>playing?pause():requestPlay()
 seek.oninput=()=>{
  const position=Number(seek.value)
  progress(position,Number(seek.max))
  player.seekTo(position,true)
 }
 for(const id of ['#repeat','#shuffle']){
  $(id).onclick=()=>{
   $(id).setAttribute('aria-pressed',!on(id))
   $(id==='#repeat'?'#shuffle':'#repeat').setAttribute('aria-pressed',false)
  }
 }
 function controls(enabled){
  for(const b of box.querySelectorAll('button'))b.disabled=!enabled
 }
 async function setTracks(list){
  if(version&&JSON.stringify(list)===JSON.stringify(tracks))return
  pause()
  tracks=list.slice(0,5)
  at=0
  ready=false
  version++
  player?.destroy()
  player=null
  controls(false)
  progress(0,0)
  if(!tracks.length){
   favorite(false)
   title('등록된 곡이 없습니다')
   return
  }
  describe()
  const id=version
  playback.innerHTML='<div id="video"></div>'
  try{
   const YT=await youtube()
   if(id!==version)return
   player=new YT.Player('video',{
    width:'100%',height:'100%',videoId:tracks[0],
    playerVars:{autoplay:1,playsinline:1,origin:location.origin,rel:0},
    events:{
     onReady:e=>{
      if(player!==e.target)return
      ready=true
      player.setVolume(volume*100)
      if(!volume)player.mute()
      controls(true)
      sync()
      tick()
      if(win.hidden)return pause()
      if(player.getPlayerState()===1){
       if(volume>0&&player.isMuted?.())player.unMute()
       state(true)
      }else requestPlay()
     },
     onStateChange:e=>{
      if(player!==e.target||!ready)return
      sync()
      if(e.data===1){
       if(win.hidden){pause();return}
       state(true)
      }else if(e.data===2){
       if(playing)pending=false
       state(false)
      }else if(e.data===0&&!win.hidden)move(1,true)
     },
     onError:e=>{
      if(player!==e.target)return
      pending=false
      state(false)
      hint.textContent='재생 오류'
      toast('재생할 수 없는 영상입니다. 외부 재생 허용 여부를 확인해 주세요.')
     }
    }
   })
  }catch{
   if(id===version)hint.textContent='연결 실패'
  }
 }
 return {setTracks,pause,
  get volume(){return volume},
  set volume(value){
   const muted=volume===0
   volume=value
   if(!ready)return
   player.setVolume(value*100)
   if(!value)player.mute()
   else if(muted)player.unMute()
  }
 }
}
