"""Full chapter regression. Only concise results go to stdout."""
import functools, http.server, json, os, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def server(root):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    return srv
def url(srv):return f'http://127.0.0.1:{srv.server_port}/'
checks=0
def check(label,ok):
    global checks
    assert ok,label
    checks+=1
    print('PASS',label,flush=True)
def state(p):return p.evaluate("JSON.parse(localStorage.vp_app_30)")
def seq(p,strings):
    for s in strings.split('|'):
        try:
            l=p.locator('dialog[open]') if p.locator('dialog[open]').count() else p.locator('body')
            if s.startswith('Дальше ·') or s=='Завершить главу':l=p.locator('body')
            if s=='Дальше':l=l.locator('#actions')
            el=l.get_by_text(s,exact=False).first
            el.wait_for(timeout=15000)
            el.click(timeout=15000)
            p.wait_for_timeout(120)
        except Exception as e:raise AssertionError('step '+s) from e
def init(b,width=375,motion='reduce'):
    context=b.new_context(viewport={'width':width,'height':812},color_scheme='dark',reduced_motion=motion)
    p=context.new_page()
    p.route('https://telegram.org/**',lambda r:r.fulfill(body=""))
    p.set_default_timeout(12000)
    p.add_init_script("""window.audioStarts=[];const old=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.audioStarts.push({duration:this.buffer.duration,offset:args[1]||0});return old.apply(this,args)};""")
    return p
def run():
    srv=server(ROOT)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'])
        p=init(b)
        errors=[]; bad=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:200]))
        p.on('response',lambda r:bad.append((r.status,r.url.split('/')[-1])) if r.status>=400 else None)
        p.goto(url(srv));p.wait_for_function('!!localStorage.vp_app_30')
        # Fetch and decode the actual deployed-format MP3 bytes using Chromium Web Audio.
        result=p.evaluate("""async()=>{const {audioNames,loadAudioBytes}=await import('./src/audio-files.mjs?v=61');const ctx=new AudioContext();const a=await Promise.all(audioNames.map(async n=>{const b=await loadAudioBytes(n);const decoded=await ctx.decodeAudioData(b.slice(0));return [n,decoded.duration,b.byteLength]}));await ctx.close();return a}""")
        manifest=json.loads((ROOT/'assets/audio/manifest.json').read_text())
        for n,d,z in result:check('browser decode '+n, d>0 and z==manifest[n]['bytes'])
        # Full visual route, wrong answer + retry included.
        seq(p,'Посмотреть во двор|Водитель|Решить ещё раз|Пешеход|Дальше|К пешеходам|Продолжить чтение|Рассмотреть улицу|Проезжая часть и тротуар|Продолжить чтение|Дальше · Зимняя')
        seq(p,'Сесть рядом с отцом|Да, до начала|Дальше|Дождаться, когда отец|Продолжить чтение|Посмотреть глазами|Выбрать словами|На тротуаре перед|Посмотреть из машины|Подожду перед|Вернуться к поездке|Посмотреть налево|Выехать перед|Из-за нас водитель|Посмотреть, как поступил отец|Вернуться к разговору|Продолжить чтение|Дальше · Свободные')
        seq(p,'Подойти к переходу|Остаться на тротуаре|За руль синей|Снижу скорость|Продолжить путь к метро|Дальше · Сорок|Выглянуть на улицу|Водитель машины|Дальше|Нет, пропускаем|Продолжить чтение|Дальше · Триста')
        seq(p,'Посмотреть из окна|Выбрать словами|За фургоном, у дальнего|Дальше|Снижать скорость|Продолжить чтение|Дальше · Одиннадцать|Проверить перед стартом|Сначала должна|Продолжить чтение|Проследить за выездом|К пешеходам|Подождать перед|Посмотреть, как поступил Андрей|Проводить машину|Вернуться к Антону|Завершить главу')
        s=state(p)
        check('six episodes',len(s['story']['readIds'])==6)
        check('ten scenes',len(s['sceneIds'])==10)
        check('18 decisions',len(s['course']['answers'])==18)
        seq(p,'Проверить себя|Со стороны тротуара|Одна|Нет, это выезд|Вернуться позже')
        first=state(p)['course']
        p.reload();p.wait_for_function('!!document.querySelector("#nav").children.length')
        check('partial quiz restored',state(p)['course']==first)
        seq(p,'Продолжить проверку|Нет, его вынудили|Водитель машины|Снизить скорость или')
        check('six exam answers passed',state(p)['course']['passed'])
        p.evaluate("let s=JSON.parse(localStorage.vp_app_30);s.course.start-=8*86400000;localStorage.vp_app_30=JSON.stringify(s)")
        p.reload();p.wait_for_function('!!document.querySelector("#nav").children.length')
        seq(p,'Повторить · пара|Когда он пристегнётся|Водитель|К прогрессу|Повторить · пара|При посадке|Нет, если манёвр|К прогрессу|Повторить · пара|Сначала нужно убедиться|Всё равно нужно уступить')
        check('all six spaced review answers',state(p)['course']['later']==[1]*6)
        check('no page errors',not errors)
        check('no failed requested resources',not bad)
        # Reopen actual animated scene with audio enabled; test mute during playback.
        p2=init(b,340,'no-preference')
        p2.goto(url(srv)+'#metro')
        p2.locator('dialog[open]').wait_for()
        # Scene controls and audio must work with user gesture and normal motion.
        sound=p2.locator('dialog[open] #sound')
        if sound.get_attribute('aria-pressed')!='true':sound.click()
        p2.wait_for_function('window.audioStarts.length>0',timeout=12000)
        check('actual animated scene starts audio',p2.evaluate('window.audioStarts[0].duration>0'))
        sound.click()
        check('mute state persists',sound.get_attribute('aria-pressed')=='false' and state(p2)['roadSound']==False)
        sound.click()
        check('unmute state persists',sound.get_attribute('aria-pressed')=='true' and state(p2)['roadSound']==True)
        # Load a real 6.0 partial save (story bodies rehydrated from unchanged text).
        old=json.loads((ROOT/'tests/fixtures/state-6.0.json').read_text())
        content=json.loads((ROOT/'content/chapter-01.json').read_text())
        for ep in content['episodes']:
            if ep['id'] in old['positions']:old['positions'][ep['id']]['body']=ep['body']
        old['preferences']={'theme':'dark','readingSize':'large'}
        old['roadSound']=False
        old['roadMotion']=False
        p3=init(b)
        p3.add_init_script('localStorage.setItem("vp_app_30",'+json.dumps(json.dumps(old,ensure_ascii=False),ensure_ascii=False)+')')
        p3.goto(url(srv))
        p3.wait_for_function('!!document.querySelector("#nav").children.length')
        restored=state(p3)
        for key in ['version','story','learning','completed','preferences','lastEpisode','roadSound','roadMotion','sceneIds','course','metro']:
            check('6.0 save '+key,restored[key]==old[key])
        check('6.0 reading position',all(restored['positions'][k]==v for k,v in old['positions'].items()))
        b.close()
    srv.shutdown()
    print(f'BROWSER_CHECKS={checks}',flush=True)
if __name__=='__main__':run()
