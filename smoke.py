"""Optional Playwright test. YouTube is simulated and writes use temporary data."""
import sys,threading,tempfile,json,os
from pathlib import Path

import server
from playwright.sync_api import sync_playwright
server.Handler.log_message=lambda *args:None
http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
threading.Thread(target=http.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%http.server_port
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 server.CONTENT=Path(tmp)/'archive.json'
 initial=json.loads((server.PUBLIC/'content.json').read_text())
 initial['posts']=initial['posts'][:3]
 initial['tracks']=['01234567899']
 initial['stories']=[{'world':'','title':'긴 이야기','text':'임시 본문입니다.\n'*40}]
 server.CONTENT.write_text(json.dumps(initial))
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(viewport={'width':1366,'height':768})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print(e)))
 p.on('response',lambda r: print(r.status,r.url) if r.status>=400 else None)
 p.on('dialog',lambda d:d.accept())
 p.route('https://www.youtube.com/oembed*',lambda r:r.fulfill(json={'title':'Test song title'}))
 p.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(content_type='text/javascript',body="""window.YT={Player:class{
 constructor(id,o){this.autoplay=o.playerVars.autoplay;this.plays=0;this.state=-1;this.video=o.videoId;this.e=o.events;window.mock=this;document.getElementById(id).replaceWith(document.createElement('iframe'));setTimeout(()=>this.e.onReady({target:this}),10)}
 setVolume(v){this.volume=v} mute(){this.muted=true} unMute(){this.muted=false} destroy(){} getPlayerState(){return this.state}
 getDuration(){return 180} getCurrentTime(){return this.position||0} seekTo(t){this.position=t}
 playVideo(){this.plays++;if(window.blockFirst&&this.plays===1){this.e.onAutoplayBlocked?.({target:this});return}this.state=1;this.e.onStateChange({target:this,data:1})}
 pauseVideo(){this.state=2;this.e.onStateChange({target:this,data:2})}
 getVideoData(){return {video_id:this.video,title:'Video '+this.video}}
 loadVideoById(id){this.video=id;this.e.onStateChange({target:this,data:1})}
}};onYouTubeIframeAPIReady()"""))
 p.goto(url+'#'+server.KEY)
 p.wait_for_selector('.w0')
 def click(sel):p.locator(sel).first.click()
 def btn(name):p.get_by_role('button',name=name,exact=True).first.click()
 def close():click('dialog header button')
 def prompts():click('nav [title=Prompts]')
 def save():btn('변경 사항 저장');p.wait_for_selector('dialog',state='hidden')
 def compact_player():
  assert p.locator('.player iframe, .screen').count()==0
  assert p.locator('iframe').count()==1 and not p.is_visible('iframe')
  assert p.is_visible('#cover') and p.is_visible('.wave')
  rect=p.locator('.player').bounding_box()
  controls=p.locator('.player .buttons').bounding_box()
  assert 0 <= rect['y']+rect['height']-controls['y']-controls['height'] < 25
  return rect
 def snap(name):
  assert not p.evaluate('document.documentElement.scrollWidth > innerWidth'), name
 p.wait_for_selector('.player.playing')
 assert p.evaluate('mock.plays===1&&mock.volume===25&&mock.autoplay===1')
 click('#sound');assert p.input_value('#volume-Music')=='25';click('#sound')
 assert p.locator('.wave b').count()==16
 assert p.locator('#cover').get_attribute('src')=='nocturne/sky.png'
 assert p.inner_text('.times span:last-child')=='03:00'
 p.evaluate('document.fonts.ready')
 compact_player()
 assert p.locator('#song').evaluate("e=>Math.abs(parseFloat(getComputedStyle(e).fontSize)-8*96/72)<.01 && document.fonts.check('8pt Galmuri9')")
 snap('main')
 seen=set()
 for _ in range(6):
  names=p.locator('.photo img').evaluate_all('images=>images.map(i=>i.alt)')
  assert len(set(names))==3
  seen.update(names)
  click('.w0 .photo')
  assert p.inner_text('#character header span').endswith(names[0])
  click('#character .ctrl')
  click('nav [title=Home]')
  assert set(names)!=set(p.locator('.photo img').evaluate_all('images=>images.map(i=>i.alt)'))
 assert len(seen)>3 and p.evaluate('mock.plays')==1
 playing_rect=compact_player()
 btn('Pause')
 assert compact_player()==playing_rect
 click('nav [title=Home]')
 assert p.evaluate('mock.plays')==1
 btn('Play')
 p.wait_for_selector('.player.playing')

 for name in ['Profile','Story','Gallery']:
  click('nav [title='+name+']');close()
 # Story uses one page at every width, and an optional image per entry.
 def story():
  click('nav [title=Story]');click('.chapter')
  p.wait_for_function("document.querySelector('.frontispiece img').naturalWidth>0")
  return p.locator('.frontispiece img').get_attribute('src')
 assert story()=='art/palace.webp'
 p.keyboard.press('ArrowRight')
 assert p.inner_text('.turns output').startswith('02')
 p.keyboard.press('ArrowLeft')
 assert p.inner_text('.turns output').startswith('01')
 for width,height in [(390,844),(844,390),(1366,768)]:
  p.set_viewport_size({'width':width,'height':height})
  paper=p.locator('.manuscript').bounding_box()
  picture=p.locator('.frontispiece').bounding_box()
  assert picture['y']+picture['height']<=paper['y']
  assert p.is_visible('.bookmark') and p.is_visible('.inkpot')
  assert p.locator('article').evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1')
 close()
 click('#admin');click('.tabs button:nth-child(5)')
 p.set_input_files('.story-image input',str(server.PUBLIC/'art/g2.webp'))
 save()
 assert story().startswith('data:image/webp')
 close()
 click('#admin');click('.tabs button:nth-child(5)');btn('기본 이미지로 되돌리기');save()
 assert story()=='art/palace.webp'
 close()
 assert json.load(open(server.CONTENT))['stories']==initial['stories']
 click('nav [title=Characters]');snap('characters');click('.directory .pager button:enabled');click('#character .ctrl')
 prompts();assert p.locator('.posts button').count()==3
 click('.posts button');assert p.inner_text('.post-text')==initial['posts'][0]['prompt'];close()
 click('#admin')
 for i in range(4):
  btn('추가');p.fill('[name=title]','제목'+str(i));p.fill('[name=prompt]','프롬프트\n'*500 if i==3 else 'prompt'+str(i))
 click('.tabs button:nth-child(2)')
 p.locator('.editor input').first.fill('https://example.com/watch?v=01234567890')
 btn('변경 사항 저장')
 assert p.locator('.editor input:invalid').count()==1
 for i in range(5):p.locator('.editor input').nth(i).fill('https://youtu.be/0123456789'+str(i))
 save()
 p.wait_for_selector('.player.playing')
 compact_player()
 btn('Next')
 assert p.evaluate('mock.video')=='01234567891'
 p.evaluate('mock.e.onStateChange({target:mock,data:0})')
 assert p.evaluate('mock.video')=='01234567892'
 btn('Previous')
 assert p.evaluate('mock.video')=='01234567891'
 p.locator('#seek').press('ArrowRight')
 assert p.evaluate('mock.position>0')
 btn('Repeat')
 p.evaluate('mock.e.onStateChange({target:mock,data:0})')
 assert p.evaluate('mock.video==="01234567891" && mock.position===0')
 btn('Shuffle')
 assert p.get_attribute('#repeat','aria-pressed')=='false'
 btn('Next')
 assert p.evaluate('mock.video')!='01234567891'
 btn('Favorite')
 assert p.evaluate("localStorage.getItem('ronty-night:heart:'+mock.video)==='1' && !localStorage.getItem('heart:'+mock.video)")
 click('#sound')
 p.locator('#volume-Music').press('ArrowRight')
 assert p.evaluate("mock.volume===26")
 click('[aria-label="Mute Music"]')
 assert p.evaluate('mock.muted&&mock.volume===0')
 p.locator('#volume-Effect').press('ArrowRight')
 assert p.input_value('#volume-Effect')=='26' and p.evaluate('mock.volume===0')
 click('[aria-label="Mute Music"]')
 click('[aria-label="Mute Effect"]')
 assert p.input_value('#volume-Effect')=='0' and p.evaluate('!mock.muted&&mock.volume===26')
 click('#sound');click('#sound')
 click('[aria-label="Mute Effect"]')
 assert p.input_value('#volume-Effect')=='26'
 click('#sound')
 assert p.locator('#cover').get_attribute('src')=='nocturne/sky.png'
 p.add_init_script('window.blockFirst=true')
 p.reload();p.wait_for_function('window.mock?.plays===1')
 compact_player()
 assert p.evaluate('!mock.muted&&mock.state!==1') and not p.inner_text('.hint')
 btn('Play')
 assert p.evaluate('!mock.muted&&mock.state===1')
 p.reload();p.wait_for_function('window.mock?.plays===1')
 click('nav [title=Home]')
 assert p.evaluate('!mock.muted&&mock.volume===25')
 p.wait_for_selector('.player.playing')
 assert p.evaluate('mock.plays')==2

 prompts();assert p.locator('.posts button').count()==6
 snap('prompts')
 click('article .turns button:last-child');assert p.inner_text('.posts button')=='제목3'
 click('.posts button')
 for width,height in [(1366,1050),(390,844),(1366,768)]:
  p.set_viewport_size({'width':width,'height':height})
  p.wait_for_selector('.post-down')
  assert p.locator('dialog').bounding_box()['height']<=800
  assert p.locator('.post-text').evaluate("e=>getComputedStyle(e).fontSize==='12px'&&e.scrollHeight>e.clientHeight")
  assert p.locator('article').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
  top=p.locator('.post-heading').bounding_box()['y']
  click('.post-down')
  assert p.locator('.post-text').evaluate('e=>e.scrollTop>0')
  assert p.locator('.post-heading').bounding_box()['y']==top
  click('.post-up')
  p.locator('.post-scroll').click()
  assert p.locator('.post-text').evaluate('e=>e.scrollTop>e.clientHeight')
  p.locator('.post-text').evaluate('e=>e.scrollTop=0')
 btn('ALL PROMPT');assert p.inner_text('.posts button')=='제목3'
 click('article .turns button:first-child');close()
 p.set_viewport_size({'width':390,'height':844});snap('mobile')
 mobile_rect=compact_player()
 btn('Pause')
 assert compact_player()==mobile_rect
 btn('Play')
 p.wait_for_selector('.player.playing')
 assert compact_player()==mobile_rect
 prompts();snap('mobile-posts');click('article .turns button:last-child');close()
 click('#admin');p.select_option('.editor select','6');p.fill('[name=title]','changed');save()
 prompts();click('article .turns button:last-child');assert p.inner_text('.posts button')=='changed';close()
 click('#admin');p.select_option('.editor select','6');btn('삭제');save()
 prompts();assert p.locator('article .turns').count()==0;close()
 data=json.load(open(server.CONTENT))
 assert len(data['posts'])==6
 # The rejected request is closed before reading the body. Avoid a large upload race.
 assert p.request.put(url+'api/content',data={}).status==403
 data['tracks']*=2
 assert p.request.put(url+'api/content',data=data,headers={'Authorization':'Bearer '+server.KEY}).status==400
 click('#admin');click('.tabs button:nth-child(2)')
 p.locator('.editor input').first.fill('https://www.youtube.com/watch?v=aaaaaaaaaaa&list=xyz')
 p.locator('.editor input').last.fill('')
 save()
 assert json.load(open(server.CONTENT))['tracks']==['aaaaaaaaaaa','01234567891','01234567892','01234567893']
 assert not errors,errors
 print('OK')
 # Test a GitHub Pages style subpath with no writable backend.
 static=b.new_page(viewport={'width':390,'height':844})
 static.set_default_timeout(4000)
 static.on('pageerror',lambda e:errors.append(str(e)))
 def route(request):
  path=request.request.url.split('/RONTY/',1)[-1].split('?')[0] or 'index.html'
  file=server.PUBLIC/path
  if not file.is_file():
   errors.append(path)
   request.abort()
  else:
   request.fulfill(path=file)
 static.route('https://example.org/RONTY/**',route)
 static.route('https://www.youtube.com/**',lambda r:r.abort())
 static.goto('https://example.org/RONTY/')
 static.wait_for_selector('.w0')
 for name in ['Profile','Story','Gallery','Prompts']:
  static.click('nav [title='+name+']')
  if name=='Story':static.locator('.chapter').first.click()
  static.click('dialog header button')
 static.click('#admin')
 static.fill('[name=title]','초안')
 static.set_input_files('.editor input[type=file]',str(server.PUBLIC/'art/g2.webp'))
 with static.expect_download() as event:
  static.click('.save')
 assert event.value.suggested_filename=='content.json'
 published=json.loads(event.value.path().read_text())
 assert published['posts'][0]['title']=='초안'
 assert published['posts'][0]['pic'].startswith('data:image/webp')
 assert server.valid(published)
 assert not errors,errors
 print('Static publication OK')

 # Serve the production paths locally. Only simulated GitHub requests may leave the editor.
 import base64
 origin='https://roronty.github.io/RONTY/'
 api='https://api.github.com/repos/roronty/RONTY/contents/docs/content.json'
 store={'data':json.loads((server.PUBLIC/'content.json').read_text()),'sha':'a'*40,'writes':0}
 store['data']['stories']=initial['stories']
 # Keep simulated GitHub transfers small when the archive has large embedded images.
 for group in ('people','gallery','posts'):
  for item in store['data'][group]:
   if item.get('pic','').startswith('data:'):item['pic']='g2'
 writes=[]
 def github(r):
  req=r.request
  headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'ETag'}
  authorized=req.headers.get('authorization')=='Bearer github_pat_simulated'
  if req.url=='https://api.github.com/user':
   return r.fulfill(status=200 if authorized else 401,headers=headers,json={'id':361605040})
  if req.method=='GET' and req.url==api+'?ref=main':
   if authorized:
    encoded=base64.b64encode(json.dumps(store['data'],ensure_ascii=False).encode()).decode()
    return r.fulfill(json={'sha':store['sha'],'content':encoded,'encoding':'base64'},headers=headers)
   return r.fulfill(json=store['data'],headers=headers)
  assert req.url==api and req.method=='PUT' and authorized
  writes.append(req.url)
  body=req.post_data_json
  assert body['branch']=='main' and 'github_pat_' not in req.post_data
  if body['sha']!=store['sha']:return r.fulfill(status=409,headers=headers)
  store['data']=json.loads(base64.b64decode(body['content']))
  assert server.valid(store['data']) and 'github_pat_' not in str(store['data'])
  store['writes']+=1
  store['sha']=str(store['writes'])*40
  return r.fulfill(headers=headers,json={'content':{'sha':store['sha']}})
 static.route(origin+'**',route)
 static.route('https://api.github.com/**',github)
 static.goto(origin)
 static.click('#admin')
 static.wait_for_selector('#token:enabled')
 assert static.url==origin+'admin.html'
 static.fill('#token','github_pat_wrong')
 static.click('form .row button')
 static.wait_for_selector('form output:has-text("실패")')
 static.check('#remember')
 static.fill('#token','github_pat_simulated')
 static.click('form .row button')
 static.wait_for_selector('.editor')
 assert static.evaluate("async()=> (await indexedDB.databases()).map(db=>db.name)")==['ronty-night-house-admin']
 static.reload()
 static.wait_for_selector('.editor')
 assert not static.input_value('#token')
 assert static.evaluate('localStorage.length+sessionStorage.length')==0
 static.fill('[name=title]','별이 빛나는 밤')
 for control in ['.tabs button:nth-child(5)', '.save', '#logout']:
  static.hover(control)
  assert static.locator(control).evaluate("e=>getComputedStyle(e,'::before').borderImageSource.includes('neon.svg')"),control
 static.click('.tabs button:nth-child(5)')
 static.set_input_files('.story-image input',str(server.PUBLIC/'art/g2.webp'))
 static.click('.save')
 static.wait_for_selector('.editor output:has-text("저장 완료")')
 assert store['data']['posts'][0]['title']=='별이 빛나는 밤'
 assert store['data']['stories'][0]['pic'].startswith('data:image/webp')
 static.click('.tabs button:nth-child(2)')
 static.locator('.editor input').first.fill('https://youtu.be/01234567890')
 static.click('.save')
 static.wait_for_selector('.editor output:has-text("저장 완료")')
 assert store['writes']==2 and store['data']['tracks']==['01234567890']
 store['sha']='e'*40
 static.click('.save')
 static.wait_for_selector('.editor output:has-text("변경되었거나")')
 assert store['writes']==2
 static.click('#logout')
 static.wait_for_selector('#token:enabled')
 static.reload()
 static.wait_for_selector('#token:enabled')
 assert not static.is_checked('#remember')
 static.fill('#token','github_pat_simulated')
 static.click('form .row button')
 static.wait_for_selector('.editor')
 static.reload()
 static.wait_for_selector('#token:enabled')
 store['data']['tracks']=[]
 static.goto(origin)
 static.click('nav [title=Prompts]')
 assert static.locator('.posts button').first.inner_text()=='별이 빛나는 밤'
 static.route('https://api.github.com/**',lambda r:r.abort())
 static.reload()
 static.click('nav [title=Prompts]')
 assert static.locator('.posts button').first.inner_text()==initial['posts'][0]['title']
 assert not errors,errors
 print('Admin, consecutive commits, conflicts and public fallback OK')
 # Simulate a full browser restart with a temporary profile and mock account.
 def restart():
  ctx=pw.chromium.launch_persistent_context(str(Path(tmp)/'profile'),executable_path=os.getenv('CHROMIUM'),headless=True)
  page=ctx.pages[0]
  page.set_default_timeout(5000)
  page.route(origin+'**',route)
  page.route('https://api.github.com/**',github)
  page.goto(origin+'admin.html')
  return ctx,page
 ctx,page=restart()
 page.check('#remember')
 page.fill('#token','github_pat_simulated')
 page.click('form .row button')
 page.wait_for_selector('.editor')
 ctx.close()
 ctx,page=restart()
 page.wait_for_selector('.editor')
 page.click('#logout')
 page.wait_for_selector('#token:enabled')
 ctx.close()
 ctx,page=restart()
 page.wait_for_selector('#token:enabled')
 ctx.close()
 assert writes==[api,api,api]
 print('Only RONTY content endpoint, 2 simulated saves and 1 rejected stale save OK')
 print('Browser restart and logout OK')
