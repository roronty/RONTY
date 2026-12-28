"""Responsive and isolation checks for RONTY. No live network or real credentials."""
from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent/'docs'
url='https://roronty.github.io/RONTY/'
assets='https://api.github.com/repos/roronty/RONTY/contents/docs/content.json?ref=main'
sizes=[(320,568),(360,640),(375,667),(390,844),(412,915),(430,932),(600,800),(768,1024),(820,1180),(1024,1366),(1440,900),(1366,768),(1024,768),(1024,620),(900,600),(1280,560),(844,390),(667,375),(568,320),(480,320),(896,414),(930,430),(1920,1080)]
data=json.loads((root/'content.json').read_text())
data['gallery']+=data['gallery'][:1]
data['people'][0].update(look='hair',dress='dress',etc='ribbon')
data['tracks']=[]
errors=[]
def handler(route):
 req=route.request
 if req.method=='GET' and req.url==assets:return route.fulfill(json=data)
 if req.method=='GET' and req.url.startswith(url):
  f=root/(req.url[len(url):].split('?')[0] or 'index.html')
  if f.is_file():return route.fulfill(path=f)
 errors.append(req.url)
 route.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page()
 p.set_default_timeout(5000)
 p.route('**/*',handler)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('Object.defineProperty(navigator,"clipboard",{value:{writeText:async txt=>{window.copied=txt}}})')
 p.goto(url)
 p.wait_for_selector('.w0')
 p.evaluate('document.fonts.ready')
 def check_neon(selector):
  item=p.locator(selector).first
  item.scroll_into_view_if_needed()
  box=item.bounding_box()
  item.hover()
  assert box==item.bounding_box(),selector
  assert item.evaluate("""e=>{
   const target=e.matches('.shortcut') ? e.querySelector('span') : e
   const lit=['::before','::after'].some(side=>getComputedStyle(target,side).borderImageSource.includes('neon.svg'))
   return lit===!e.disabled
  }"""),selector
 for x,y in sizes:
  p.set_viewport_size(dict(width=x,height=y))
  pitch=14 if x<=700 or y<=540 else 17
  assert p.evaluate("""pitch=>{
   const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect()
   for(const s of ['body','.wall','#character .room']){
    let css=getComputedStyle(q(s))
    if(!css.backgroundSize.split(', ').every(a=>a===pitch+'px '+pitch+'px') ||
      css.backgroundImage.split('linear-gradient').length!==3)return false
   }
   if(r('.player').bottom>r('#desktop').bottom+1||r('#tray').right>r('footer').right+1)return false
   const icons=Array.from(document.querySelectorAll('nav .shortcut'))
   if(innerWidth>900 && innerWidth>innerHeight && new Set(icons.map(e=>e.offsetLeft)).size!==1)return false
   return icons.length===6 && icons.every(e=>{
    let a=e.getBoundingClientRect()
    return e.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))
   }) && getComputedStyle(q('.wall')).pointerEvents==='none'
  }""",pitch),(x,y)
  check_neon('nav [title=Characters]')
  assert p.locator('nav [title=Characters] span').evaluate("""e=>{
   const bounds=e.closest('#desktop').getBoundingClientRect(),r=e.getBoundingClientRect()
   const gap=-parseFloat(getComputedStyle(e,'::after').left)
   return r.left-gap>=bounds.left && r.right+gap<=bounds.right
  }"""),(x,y)
  p.click('nav [title=Characters]')
  assert p.locator('#roster .mini').count()==10
  assert p.locator('#character .room').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(x,y)
  assert not p.locator('#character :is(.ornament,[src*="rose.png"],[src*="skull.png"])').count()
  jewel=p.locator('#character .copy-bar + .books .brooch[src$="wings.png"]')
  jewel.scroll_into_view_if_needed()
  assert jewel.evaluate("""e=>{
   const b=e.getBoundingClientRect(),r=e.closest('.room').getBoundingClientRect()
   return e.naturalWidth>0 && b.height>0 && b.top>=r.top-1 && b.bottom<=r.bottom+1
  }"""),(x,y)
  p.click('#character .ctrl')
 print(len(sizes),'viewport and grid checks passed')
 p.set_viewport_size(dict(width=1440,height=920))
 assert p.locator('#house').bounding_box()['width']==1280
 assert p.locator('#house').bounding_box()['height']==768
 assert p.evaluate("""()=>{
   const wall=document.querySelector('.wall')
   const pose=()=>Array.from(wall.children,x=>x.getBoundingClientRect().x)
   const prev=pose(),m=wall.querySelector('.moon')
   m.style.setProperty('--x',39)
   const after=pose()
   m.style.removeProperty('--x')
   return prev.filter((n,i)=>n!==after[i]).length===1
 }""")
 p.locator('.wall img').evaluate_all("nodes=>nodes.forEach(n=>n.hidden=true)")
 assert p.locator('.wall img:visible').count()==0
 assert p.locator('.wall').evaluate("e=>!getComputedStyle(e).backgroundImage.includes('url(')")
 p.locator('.wall img').evaluate_all("nodes=>nodes.forEach(n=>n.hidden=false)")
 h=p.locator('.w0 header').bounding_box()
 p.mouse.move(h['x']+30,h['y']+10)
 p.mouse.down()
 p.mouse.move(h['x']+70,h['y']+60,steps=3)
 p.mouse.up()
 assert p.locator('.w0 header').bounding_box()['x']>h['x']+28
 p.click('nav [title=Characters]')
 for selector in ['.mini','.pager button:disabled','.pager button:enabled','.prompt-row .clip','.copy-bar button']:
  check_neon(selector)
 p.locator('#roster button').first.click()
 p.locator('.prompt-row .clip').first.click()
 assert p.evaluate('window.copied')=='hair'
 p.click('.copy-bar button')
 assert p.evaluate('window.copied')=='hair, dress, ribbon'
 p.click('#character .ctrl')
 p.click('nav [title=Gallery]')
 assert p.locator('.album button').count()==6
 check_neon('.album .print')
 check_neon('.turns .forward')
 p.click('.turns .forward')
 assert p.locator('.album button').count()==1
 p.click('.album button')
 check_neon('.turns .return')
 p.click('.turns .return')
 assert p.locator('.album button').count()==1
 p.click('dialog .ctrl')
 p.click('nav [title=Prompts]')
 check_neon('.posts button')
 p.locator('.posts button').first.click()
 check_neon('.post-actions button:last-child')
 p.locator('.post-actions button').first.click()
 assert p.evaluate('window.copied')==data['posts'][0]['prompt']
 p.click('dialog .ctrl')
 p.click('nav [title=Story]')
 chapter=p.locator('.chapter').first
 frame="""e=>getComputedStyle(e,'::before').borderImageSource.includes('neon.svg') &&
             getComputedStyle(e,'::after').backgroundImage.includes('diamond.svg')"""
 chapter.hover()
 assert chapter.evaluate(frame)
 p.mouse.move(1,1)
 p.keyboard.press('Tab')
 chapter.focus()
 assert chapter.evaluate(frame)
 p.click('dialog .ctrl')
 check_neon('#start')
 p.click('#start')
 check_neon('#popover button')
 p.click('#popover button[title=Admin]')
 p.wait_for_selector('#token:enabled')
 check_neon('form .row button')
 print('Neon controls, disabled states and geometry OK')
 assert not errors,errors
 print('PC frame, independent layers, drag, character copy, gallery paging/return and prompt copy OK')
 b.close()
