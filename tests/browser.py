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
            el=l.locator('button, summary').filter(has_text=s).first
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
def fits(p):
    return p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(e=>e.scrollWidth<=e.clientWidth+1)""")
def settled(p):
    p.wait_for_function('document.querySelector("#nav").children.length>0')
def single(p):
    return p.locator('#view .vp-btn--primary:visible').count()==1 and '%' not in p.locator('#view').inner_text()
def scene(p):
    return p.locator('dialog[open] #book')
def additional(b,srv,finished):
    p=init(b,320)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:100]))
    p.set_viewport_size({'width':320,'height':568})
    p.goto(url(srv));settled(p)
    check('one start button, no stacked statistics',single(p) and p.locator('.toc-row:visible').count()==0)
    check('compact mobile start fits above tabs',fits(p) and p.locator('.next-step button').bounding_box()['y']+52<p.locator('#nav').bounding_box()['y'])
    seq(p,'Начать главу|Посмотреть во двор|Водитель|Дальше|К пассажирам|Продолжить чтение|Рассмотреть улицу|Выбрать словами|У колёс припаркованной')
    photo=scene(p).locator('#media')
    key=scene(p).locator('.photo-key')
    rect=photo.bounding_box()
    check('photo keeps all three numbers including selected and correct on 320px',
          photo.locator('.photo-number').count()==3 and photo.locator('.selected').inner_text()=='3'
          and photo.locator('.correct').inner_text()=='1' and fits(p))
    check('photo labels and answer roles stay outside the image',
          all(label in key.inner_text() for label in ('Граница дороги','Тротуар','Проезжая часть','Твой ответ','Верный ответ'))
          and key.bounding_box()['y']>=rect['y']+rect['height']-1)
    seq(p,'Продолжить чтение')
    check('wrong answers unlock the story',state(p)['sceneIds']==['yard','photo'])
    seq(p,'Дальше · Зимняя|Сесть рядом с отцом|Нет, сзади|Дальше')
    prior=state(p)['course']['answers']
    zoom=p.get_by_role('button',name='Увеличить объявление Ford Focus II')
    zoom.click()
    listing=p.get_by_role('dialog',name='Ford Focus II',exact=True)
    check('phone opens readable listing',listing.is_visible() and '660 000 ₽' in listing.inner_text()
          and listing.locator('img').evaluate('async im=>{await im.decode();return im.naturalWidth>0}'))
    listing.get_by_role('button',name='Закрыть').click()
    listing.wait_for(state='hidden')
    check('closing listing preserves question and attempt',
          zoom.evaluate('b=>b.matches(":focus")') and state(p)['course']['answers']==prior)
    seq(p,'Поднести экран')
    check('phone consequence, rule and readable controls',fits(p) and 'Экран перетягивает' in scene(p).inner_text())
    seq(p,'Продолжить чтение|Посмотреть глазами|Выбрать словами|За багажником|Решить за водителя|Медленно подам')
    check('pedestrian had to stop','Он остановился' in scene(p).inner_text())
    seq(p,'Посмотреть, как поступил отец|Вернуться к поездке|Посмотреть налево|Выехать перед|Машины остановились рядом|К разбору выезда|Посмотреть, как поступил отец|Вернуться к разговору|Продолжить чтение|Дальше · Свободные')
    seq(p,'Подойти к переходу')
    check('reduced motion keeps introduction','До метро осталась' in scene(p).inner_text())
    seq(p,'К вопросу|Выйти на зебру|За руль синей')
    check('reduced motion keeps driver briefing','Теперь ты за рулём' in scene(p).inner_text())
    seq(p,'К вопросу|Сохраню скорость')
    check('driver mistake has its own outcome','Машина миновала зебру' in scene(p).inner_text())
    before=state(p)['course']
    seq(p,'ПДД РФ')
    check('inline rule, explicit outbound link',scene(p).locator('.rule-card[open] blockquote').is_visible() and scene(p).locator('.rule-card a[href*="consultant.ru"]').count()==1 and len(p.context.pages)==1)
    seq(p,'ПДД РФ|Сравнить оба варианта|Продолжить путь к метро')
    check('comparison does not record an answer',state(p)['course']==before and p.locator('.metro-return').is_visible())
    check('wrong driver answer returns to matching story and focus',p.locator('.metro-return:focus').count()==1 and 'пронеслась мимо' in p.inner_text('.metro-return') and state(p)['metro']['driver']['last'] is False)
    seq(p,'Дальше · Сорок|Выглянуть на улицу|Велосипедист|Дальше|Да, мы справа|Продолжить чтение')
    check('cafe incorrect outcome and focus',p.locator('.scene-return:focus').count()==1 and 'упёрся ногой' in p.inner_text('.scene-return'))
    seq(p,'Дальше · Триста')
    seq(p,'Посмотреть из окна|Выбрать словами|Позади синей|Дальше|Только посигналить')
    check('warning does not count as braking','подал сигнал' in scene(p).inner_text())
    seq(p,'Продолжить чтение')
    check('the child waits after an unsafe choice','пропуская синюю' in p.inner_text('.scene-return'))
    seq(p,'Дальше · Одиннадцать|Проверить перед стартом|Да, если ехать|Продолжить чтение')
    check('no repeated paragraph after sale',p.inner_text('#view').count('Когда всё закончилось')==1)
    seq(p,'Проследить за выездом|К велосипедистам|К выезду|Медленно выехать')
    check('unsafe start blocks pedestrian','Колесо остановилось' in scene(p).inner_text())
    seq(p,'Посмотреть, как поступил Андрей|Проводить машину|Вернуться к Антону|Завершить главу')
    bad=state(p)
    check('18 mistakes without forced retries',len(bad['course']['answers'])==18 and all(x==dict(first=False,last=False,count=1) for x in bad['course']['answers'].values()))
    check('all episodes and scenes finished despite mistakes',len(bad['story']['readIds'])==6 and len(bad['sceneIds'])==10)
    p.reload();settled(p)
    check('mistakes and story progress survive reload',single(p) and state(p)['course']==bad['course'] and state(p)['story']==bad['story'])
    seq(p,'Мой путь|Решения по сценам')
    check('first attempts and current status are distinct','0 из 18 ответов' in p.inner_text('#view') and 'Повторить' in p.inner_text('#view') and fits(p))
    seq(p,'Практика|Дорожные сцены|Рыжая машина|Подождать, пока обе')
    check('safe car decision first','Отец пропустил обе машины' in scene(p).inner_text() and 'затормозил' not in scene(p).inner_text())
    seq(p,'А если бы выехали|Из-за нас водитель|Вернуться к разговору|Продолжить чтение|Последний выезд|К пешеходам|Подождать перед')
    check('safe choice lets pedestrian through','Человек прошёл' in scene(p).inner_text() and 'Колесо остановилось' not in scene(p).inner_text())
    seq(p,'А если бы Андрей|Вернуться к своему решению|Проводить машину|Вернуться к Антону')
    check('practice and comparisons leave first attempts intact',state(p)['course']==bad['course'])
    seq(p,'Практика|Дорожные лаборатории|Открыть')
    check('lab distinguishes topic from cumulative total','В ЭТОЙ ТЕМЕ' in p.inner_text('#view').upper() and 'Во всех лабораториях' in p.inner_text('#view') and fits(p))
    seq(p,'Практика|Уроки по темам|Кто находится|ПДД РФ')
    check('lesson opens a local rule card',p.locator('#view .rule-card[open]').is_visible() and fits(p))
    check('zero page errors on wrong route',not errors)
    # A legacy reader may have finished the manuscript before five decisions were added.
    old=json.loads(json.dumps(finished))
    for k in ['metro0','metro1','cafe0','cafe1','blind0']:del old['course']['answers'][k]
    old['metro']={}
    old['course']['exam']=[1]*6
    old['course']['passed']=True
    p.evaluate('s=>localStorage.setItem("vp_app_30",JSON.stringify(s))',old)
    p.reload();settled(p)
    check('legacy 13/18 has a single route to metro',single(p) and 'Осталось 5 заданий' in p.inner_text('#view') and 'К метро' in p.inner_text('#view'))
    seq(p,'Продолжить · К метро|К вопросу|Остаться на тротуаре|За руль синей|К вопросу|Снижу скорость|Продолжить путь к метро')
    check('catch-up returns to next missing scene',single(p) and 'Окно кафе' in p.inner_text('#view') and state(p)['positions']==old['positions'] and state(p)['course']['exam']==[1]*6)
    p.close()
    # Animation completion must not replace the text, even after the old transition deadline.
    p=init(b,390,'no-preference')
    p.goto(url(srv)+'#metro')
    scene(p).locator('#actions .main').wait_for()
    check('foot intro waits past end of animation','Перед переходом' in scene(p).inner_text())
    seq(p,'К вопросу|Остаться на тротуаре|За руль синей')
    scene(p).locator('#actions .main').wait_for()
    check('driver intro waits past end of animation','Теперь ты за рулём' in scene(p).inner_text())
    seq(p,'Посмотреть ещё раз|Пропустить движение')
    check('skip preserves driver briefing','Теперь ты за рулём' in scene(p).inner_text())
    seq(p,'К вопросу|Снижу скорость|К дорожным сценам')
    check('animated practice isolated',not state(p)['course']['answers'])
    p.close()
    # Reopen the exact bookmark below the sticky reading toolbar, including at the largest text size.
    for width,height,large in [(430,812,False),(320,568,True),(390,844,True)]:
        p=init(b,width)
        p.set_viewport_size(dict(width=width,height=height))
        p.goto(url(srv));settled(p)
        if large:
            p.get_by_role('button',name='Настройки',exact=True).click()
            p.locator('select').nth(1).select_option('xlarge')
            p.reload();settled(p)
        seq(p,'Начать главу|Посмотреть во двор|Пешеход|Дальше|К пешеходам|Продолжить чтение')
        paragraph=p.locator('[data-paragraph="12"]')
        paragraph.evaluate('e=>e.scrollIntoView()')
        p.wait_for_function("()=>{const s=JSON.parse(localStorage.vp_app_30);return s.positions[s.lastEpisode]?.paragraph===12}")
        prior=state(p)
        p.reload();settled(p)
        p.locator('[data-paragraph="12"]:focus').wait_for()
        check('direct resume after partial reading',p.locator('article').is_visible() and fits(p))
        k=prior['lastEpisode']
        restored=state(p)
        check(f'paragraph 12 restored after reload at {width}',restored['lastEpisode']==k
              and restored['positions'][k]==prior['positions'][k] and restored['positions'][k]['paragraph']==12
              and paragraph.evaluate('e=>document.activeElement===e'))
        if large:
            check(f'large text restored at {width}',paragraph.evaluate("e=>getComputedStyle(e).fontSize")=='26px')
        header=p.locator('#header')
        bar=header.bounding_box()
        box=paragraph.bounding_box()
        gap=box['y']-(bar['y']+bar['height'])
        check(f'paragraph visible at the top at {width} (gap {gap:.1f}px)',
              header.is_visible() and paragraph.is_visible() and fits(p)
              and 0<=gap<30 and box['y']+box['height']<=height
              and paragraph.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+2,r.top+2))}'))
        p.close()

def comprehensive(b,srv):
    # Run every lesson and laboratory through the UI, including repeated cases
    # in the integrated trip. Evaluate only public feedback; keep the answer key in the fixture.
    p=init(b,375)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)[:100]))
    p.on('response',lambda r: errors.append(str(r.status)) if r.status>=400 else None)
    p.goto(url(srv));settled(p)
    p.set_default_timeout(6000)
    def click(label):
        p.get_by_role('button',name=label,exact=True).first.click()
    def practice():
        p.locator('#nav button').nth(1).click()
    def submit(values):
        for index in values:
            p.locator('.app-options input').nth(index).check()
        click('Проверить')
        p.locator('#feedback').wait_for()
        return p.locator('#feedback strong').inner_text()=='Верно.' and fits(p)
    book=json.loads((ROOT/'content/chapter-01.json').read_text())
    for i,lesson in enumerate(book['lessons']):
        practice()
        p.get_by_text('Уроки по темам',exact=True).click()
        p.locator('.topic-link').nth(i).click()
        p.locator('.rule-card summary').click()
        assert p.locator('.rule-card[open] blockquote').count() and fits(p)
        click('К заданиям')
        for n,q in enumerate([q for q in book['questions'] if q['lessonId']==lesson['id']]):
            assert p.locator('#view h3').inner_text()==q['question']
            pick=next(k for k,o in enumerate(q['options']) if o['id']==q['correctOptionId'])
            check('lesson '+q['id'],submit([pick]))
            click('Следующий вопрос' if n<2 else 'К уроку')
    check('8 lessons and 24 answers',len(state(p)['story']['lessonIds'])==8 and len(state(p)['story']['answers'])==24)
    cases=json.loads((ROOT/'content/simulations-01.json').read_text())
    # Choose the UI controls by option ID. The case engine itself has separate tests.
    keys=p.evaluate("""async ([cases,book])=>{
        const {createSimulationEngine}=await import('./src/simulation-engine.mjs?v=65')
        const sim=createSimulationEngine(cases,book)
        return Object.fromEntries(cases.cases.map(item=>{
            const q=sim.get(item.id)
            const right=sim.evaluate(item.id,[q.options[0].id]).correctIds
            return [item.id,q.options.flatMap((o,i)=>right.includes(o.id)?[i]:[])]
        }))
    }""",[cases,book])
    for i,lab in enumerate(cases['labs']):
        practice()
        click('Дорожные лаборатории')
        p.get_by_role('button',name='Открыть',exact=True).nth(i).click()
        for n,case in enumerate(lab['caseIds']):
            if n==0 and i==0:
                assert not submit([1])
                check('wrong lab attempt is not complete',not state(p)['completed'])
                click('Повторить')
            check('lab '+str(i+1)+' task '+str(n+1),submit(keys[case]))
            click('Следующая ситуация' if n+1<len(lab['caseIds']) else 'К лабораториям')
    s=state(p)
    check('six labs, 16 unique credited cases',len(s['completed'])==len(set(s['completed']))==16)
    p.reload();settled(p)
    check('lesson and lab saves reload intact',all(state(p)[k]==s[k] for k in ['learning','story','completed','course']))
    check('no lesson/lab resource or JS errors',not errors)
    p.close()
    # Mobile, desktop, Telegram safe area and touch interaction with the actual drawings.
    for width,height,theme in [(320,568,'light'),(390,844,'dark'),(430,932,'light'),(1366,768,'dark')]:
        ctx=b.new_context(viewport=dict(width=width,height=height),has_touch=width<500,is_mobile=width<500,color_scheme=theme,reduced_motion='reduce')
        p=ctx.new_page()
        p.set_default_timeout(6000)
        p.route('https://telegram.org/**',lambda r:r.fulfill(body=""))
        p.add_init_script('window.Telegram={WebApp:{contentSafeAreaInset:{top:8,bottom:12}}}')
        p.goto(url(srv));settled(p)
        cta=p.locator('.next-step button').bounding_box()
        check('main action visible '+str(width),single(p) and fits(p) and cta['y']+cta['height']<=p.locator('#nav').bounding_box()['y'])
        click('Настройки')
        p.locator('select').nth(1).select_option('xlarge')
        p.reload();settled(p)
        check('large type retained '+str(width),state(p)['preferences']['readingSize']=='xlarge')
        practice()
        click('Дорожные сцены')
        for name,x,y in [('Последняя фотография',.91,.455),('Пешеход у выезда',.5,.59),('За фургоном',.68,.37)]:
            p.locator('.scene-list button').filter(has_text=name).click()
            # The introductory canvas is replaced at the first animation frame
            # in reduced-motion mode. Measure the actual interactive canvas.
            canvas=scene(p).locator('#media.tap > canvas:not(.dissolve)')
            canvas.wait_for(state='visible')
            rect=canvas.bounding_box()
            assert rect and rect['width']>0 and rect['height']>0, name
            pos={'x':x*rect['width'],'y':y*rect['height']}
            if width<500:canvas.tap(position=pos)
            else:canvas.click(position=pos)
            scene(p).get_by_text('Верно',exact=True).wait_for()
            if name=='Последняя фотография':
                check('correct photo choice retains both roles '+str(width),
                      scene(p).locator('#media .photo-number.correct.selected').inner_text()=='1'
                      and scene(p).locator('#media .photo-number').count()==3)
            scene(p).locator('.rule-card summary').click()
            check(name+' touch and rules '+str(width),fits(p) and scene(p).locator('blockquote').first.is_visible())
            p.locator('dialog[open] #dismiss').click()
            p.locator('dialog.yard').wait_for(state='detached')
        check('practice isolation '+str(width),not state(p)['course']['answers'] and not state(p)['sceneIds'])
        ctx.close()

def metro_checks(b,srv):
    p=init(b,320)
    p.set_viewport_size(dict(width=320,height=568))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)[:120]))
    art=[]
    p.on('response',lambda r:art.append(r.status) if '/scenes/metro-' in r.url else None)
    p.goto(url(srv)+'#metro');settled(p)
    view=scene(p);view.wait_for()
    def no_scroll():
        return fits(p) and view.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    check('metro reduced motion opens immediately',view.locator('#actions .main').is_visible() and not view.locator('.controlstrip').count())
    seq(p,'К вопросу|Выйти на зебру')
    check('metro alternative pedestrian outcome','Макс вышел на зебру' in view.inner_text() and no_scroll())
    seq(p,'Решить ещё раз|Остаться на тротуаре')
    check('metro safe foot outcome','Макс всё ещё на тротуаре' in view.inner_text())
    seq(p,'За руль синей|К вопросу|Сохраню скорость')
    check('metro art and no autoplay',art==[200,200] and not p.evaluate('window.audioStarts.length'))
    seq(p,'Попробовать ещё раз|Снижу скорость')
    check('metro retry ends before zebra','Остановились до зебры' in view.inner_text())
    p.locator('dialog[open] #type').click()
    seq(p,'Сравнить оба варианта')
    seek=view.locator('#metro-seek')
    check('comparison fits narrow screen with larger type',no_scroll() and seek.bounding_box()['height']>=44)
    seek.focus()
    p.keyboard.press('Home')
    check('comparison keyboard rewind',seek.input_value()=='0' and 'одной точке' in seek.get_attribute('aria-valuetext'))
    p.keyboard.press('End')
    check('comparison keyboard end',seek.input_value()=='100' and 'за переходом' in seek.get_attribute('aria-valuetext'))
    p.keyboard.press('Tab')
    check('comparison tab order',view.locator('#actions .main').evaluate('e=>e.matches(":focus")'))
    p.keyboard.press('Shift+Tab')
    check('comparison reverse tab',seek.evaluate('e=>e.matches(":focus-visible")'))
    seq(p,'Повторить торможение')
    check('no stale controls or new scores after replay',not seek.count() and not state(p)['course']['answers'] and not errors)
    p.keyboard.press('Escape')
    p.locator('dialog[open]').wait_for(state='detached')
    p.close()

    p=init(b,1280,'no-preference')
    p.route('**/scenes/metro-*.webp',lambda r:r.abort())
    p.on('pageerror',lambda e: errors.append(str(e)[:100]))
    p.goto(url(srv)+'#metro');settled(p)
    view=scene(p)
    def drawn():
        return view.locator('#media canvas').first.evaluate('c=>c.getContext("2d").getImageData(700,300,1,1).data[3]===255')
    seq(p,'Пропустить движение')
    check('curb fallback and skip',drawn() and no_scroll())
    seq(p,'К вопросу|Остаться на тротуаре|К исходу|За руль синей|Пауза')
    check('pause in driver view',drawn() and 'Теперь ты за рулём' in view.inner_text())
    seq(p,'Продолжить|Сначала|Пропустить движение|К вопросу|Сохраню скорость')
    view.locator('#motion').click()
    check('interrupt movement keeps correct driver outcome','Машина миновала зебру' in view.inner_text() and not view.locator('.controlstrip').count() and not errors)
    p.close()

def review_checks(b,srv):
    # All variations and all six scrubbers, including a third driving choice.
    p=init(b,375)
    p.set_viewport_size(dict(width=375,height=740))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:90]))
    p.on('response',lambda r:errors.append(str(r.status)) if r.status>=400 else None)
    tests=[
      ('yard','Водитель|Дальше|К пешеходам',1),
      ('photo','Выбрать словами|У бордюра',0),
      ('belt','Нет, сзади|Дальше|Показать, как только',1),
      ('walk','Выбрать словами|На тротуаре|Решить за водителя|Подожду перед',0),
      ('car','Выехать перед|Из-за нас водитель',1),
      ('cafe','Велосипедист',0),
      ('blind','Выбрать словами|Позади синей|Дальше|Ускориться',1),
      ('owner','Да, если ехать',1),
      ('bike','К пешеходам|Подождать перед',0)]
    def scrub(key,count):
        seq(p,'Разобрать по кадрам')
        range_=view.locator('#scene-time')
        buttons=view.locator('.take-buttons button[aria-pressed]')
        assert buttons.count()==count and range_.get_attribute('aria-valuetext')
        range_.focus()
        p.keyboard.press('Home')
        assert range_.input_value()=='0'
        p.keyboard.press('PageUp')
        for i in range(count):
            buttons.nth(i).click()
            assert buttons.nth(i).get_attribute('aria-pressed')=='true' and range_.input_value()=='10'
        if key!='car':
            camera=view.locator('.take-buttons button:not([aria-pressed])')
            assert camera.count()==1 and camera.inner_text()=='Вид сверху'
            camera.click()
            check('camera keeps time and action '+key,range_.input_value()=='10'
                  and buttons.nth(count-1).get_attribute('aria-pressed')=='true'
                  and view.locator('#media canvas').get_attribute('aria-label').startswith('Вид сверху.'))
            camera.click()
        range_.focus()
        p.keyboard.press('End')
        check('scrub without reset '+key,range_.input_value()=='100' and fits(p) and view.locator('.take-caption').is_visible())
        seq(p,'К разбору')
        assert not range_.count()
    for key,steps,correct in tests:
        p.goto(url(srv)+'?practice='+key+'#'+key)
        settled(p)
        view=scene(p);view.wait_for()
        seq(p,steps)
        if key=='belt':
            check('phone at green has its own effect','Загорелся зелёный' in view.inner_text() and 'Макс убрал телефон' not in view.inner_text())
        if key=='blind':
            check('acceleration is different from honking','нажал на газ' in view.inner_text() and 'подал сигнал' not in view.inner_text())
        if key in ['walk','car','cafe','blind','bike']:
            scrub(key,3 if key=='blind' else 2)
        if key=='car':seq(p,'Посмотреть, как поступил отец|Вернуться к разговору')
        if key=='cafe':
            seq(p,'Дальше|Да, мы справа')
            scrub('exit',2)
        seq(p,'А если изменить условия?')
        view.locator('#actions button').nth(1-correct).click()
        check('variant error status '+key,view.locator('.answer-status[data-result=wrong] svg').count()==1
              and 'Неверно' in view.inner_text() and fits(p))
        seq(p,'Решить ещё раз')
        view.locator('#actions button').nth(correct).click()
        check('new conditions '+key,'Верно' in view.inner_text() and fits(p) and view.locator('.rule-card summary').is_visible())
        seq(p,'К основной сцене')
        assert view.locator('#head').evaluate('e=>e.matches(":focus")')
        p.keyboard.press('Escape')
        p.locator('dialog.yard').wait_for(state='detached')
    check('practice and comparisons keep the save intact',not state(p)['course']['answers'] and not state(p)['sceneIds'] and not errors)
    p.close()

def animated_checks(b,srv):
    p=init(b,390,'no-preference')
    p.emulate_media(color_scheme='light')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:95]))
    p.add_init_script("""window.hornHz=[];window.pans=[];
    const pan=AudioContext.prototype.createStereoPanner;
    AudioContext.prototype.createStereoPanner=function(){const o=pan.call(this);window.pans.push(o);return o};
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.hornHz.push(this.frequency.value);return start.apply(this,args)};""")
    p.goto(url(srv)+'#blind');settled(p)
    seq(p,'Выбрать словами|За фургоном, у|Дальше|Только посигналить')
    view=scene(p)
    if view.locator('#sound').get_attribute('aria-pressed')!='true':view.locator('#sound').click()
    p.wait_for_function('window.hornHz.length===2')
    seq(p,'Пауза')
    check('sound follows the horn choice',p.evaluate('window.hornHz')==[410,505] and p.evaluate('pans.length')>0)
    seq(p,'Продолжить|К исходу|Разобрать по кадрам')
    before=p.evaluate('[audioStarts.length,hornHz.length]')
    seq(p,'Ускориться|Тормозить')
    check('scrubbing is silent and keeps the selected answer',p.evaluate('[audioStarts.length,hornHz.length]')==before and not state(p)['course']['answers'])
    seq(p,'К разбору')
    check('review returns to the actual choice','подал сигнал' in view.inner_text() and fits(p))
    p.keyboard.press('Escape')
    p.locator('dialog[open]').wait_for(state='detached')
    check('deep link restores focus to its entry',p.locator('[data-scene="blind"]:focus').count()==1 and not errors)
    p.close()

def scene_review_checks(b,srv,width=390):
    p=init(b,width)
    p.set_viewport_size(dict(width=width,height=568 if width==320 else 844))
    p.goto(url(srv));settled(p)
    seq(p,'Начать главу|Посмотреть во двор|Водитель|Дальше|К пешеходам|Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    seq(p,'Разделы|Практика')
    original=state(p)
    first={'first':False,'last':False,'count':1}
    assert original['course']['answers']['yard0']==first
    assert 'sceneReviews' not in original['course']
    check('story mistake is recommended', 'Разобрать ситуацию' in p.inner_text('.practice-lead'))

    # The same choices in the free scene list must not resolve the error or affect another decision.
    seq(p,'Дорожные сцены|Под окнами|Пешеход|Дальше|К велосипедистам|К сценам')
    check('free viewing never writes practice or story results',state(p)==original)
    p.locator('#nav button').nth(1).click()
    seq(p,'Разобрать ситуацию')
    p.keyboard.press('Escape')
    p.locator('dialog.yard').wait_for(state='detached')
    check('cancel before answering preserves the error',state(p)==original)
    if width==320:
        seq(p,'Разбор ошибок|Под окнами')
    else:
        seq(p,'Разобрать ситуацию')
    seq(p,'Пешеход|Дальше|К велосипедистам|К сценам')
    check('successful review changes recommendation',fits(p) and 'Разобрать ситуацию' not in p.inner_text('.practice-lead')
          and 'Ошибки исправлены' in p.inner_text('.mistakes summary'))
    p.reload();settled(p)
    p.locator('[data-paragraph="1"]:focus').wait_for()
    seq(p,'Разделы|Практика|Разбор ошибок')
    check('resolved error remains in history after reload',
          'Исправлено' in p.inner_text('.mistakes') and 'Разобрать ситуацию' not in p.inner_text('.practice-lead'))
    after=state(p)
    review=after['course'].pop('sceneReviews')
    check('only the missed decision has a separate review',review=={'yard0':{'storyCount':1,'correct':True}})
    check('first answer, skills, bookmark and other progress are intact',
          after['course']['answers']['yard0']==first and after==original)
    seq(p,'История|Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    check('reader resumes at the same line after practice','Есть разговор' in p.inner_text('[data-paragraph]:focus'))
    p.close()

def telegram_story_checks(b,srv):
    # Telegram WebApp bridge stub on mobile Chromium. No #scene routes or injected progress.
    ctx=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True,
                      device_scale_factor=2,reduced_motion='reduce')
    ctx.route('https://telegram.org/**',lambda r:r.fulfill(body=""))
    ctx.add_init_script("""window.Telegram={WebApp:{
      ready(){this.started=true},expand(){this.expanded=true},contentSafeAreaInset:{top:16,bottom:12},
      BackButton:{onClick(cb){this.press=cb},show(){this.visible=true},hide(){this.visible=false}}
    }}""")
    def reopen():
        p=ctx.new_page()
        p.set_default_timeout(10000)
        p.goto(url(srv));settled(p)
        assert p.url==url(srv) and p.evaluate('Telegram.WebApp.started && Telegram.WebApp.expanded')
        return p
    p=reopen()
    check('Telegram bridge and safe area',p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--tg-content-safe-area-inset-top')")=='16px' and fits(p))
    # A previous installation left invalid JSON, while this installation has a valid save.
    p.evaluate("localStorage.setItem('vp_living_20','{broken')")
    p.close()
    p=reopen()
    check('corrupt legacy key does not block current save',not p.inner_text('#storage').strip())
    tabs=p.locator('#nav')
    check('four editorial sections',tabs.locator('button').all_text_contents()==['История','Практика','Мой путь','Экзамен'])
    p.locator('.next-step button').tap()
    toggle=p.get_by_role('button',name='Разделы',exact=True)
    check('reader hides tabs',tabs.is_hidden() and toggle.get_attribute('aria-expanded')=='false')
    toggle.tap()
    check('reader restores navigation',tabs.is_visible() and toggle.get_attribute('aria-expanded')=='true')
    p.keyboard.press('Escape')
    check('escape returns focus to reader controls',tabs.is_hidden() and toggle.evaluate('e=>e===document.activeElement'))
    p.get_by_role('button',name='Посмотреть во двор').tap()
    scene(p).get_by_role('button',name='Водитель',exact=True).tap()
    scene(p).locator('.rule-card summary').first.tap()
    first={'first':False,'last':False,'count':1}
    check('wrong answer has text and an icon',scene(p).locator('.answer-status[data-result=wrong] svg').count()==1
          and 'Неверно' in scene(p).inner_text())
    check('Telegram wrong choice explains walking and opens 1.2',fits(p) and 'Антон идёт по тротуару' in scene(p).inner_text()
          and scene(p).locator('.rule-card[open] blockquote').is_visible() and state(p)['course']['answers']['yard0']==first)
    seq(p,'Дальше|К пешеходам|Продолжить чтение')
    p.locator('[data-paragraph]:focus').wait_for()
    check('return cue is static under reduced motion',p.locator('.reading-return:focus').evaluate(
          "e=>getComputedStyle(e).animationName==='none'"))
    s=state(p)
    ep=s['lastEpisode']
    at=s['positions'][ep]['paragraph']
    check('Telegram returns to the exact line',s['sceneIds']==['yard'] and 'Есть разговор' in p.inner_text('[data-paragraph]:focus')
          and p.locator('[data-paragraph]:focus').get_attribute('data-paragraph')==str(at))
    p.wait_for_function("!document.querySelector('.reading-return')")
    check('temporary highlight leaves focus and saved position intact',
          p.locator('[data-paragraph]:focus').get_attribute('data-paragraph')==str(at)
          and state(p)['positions'][ep]['paragraph']==at)
    p.close()
    p=reopen()
    restored=state(p)
    check('Telegram reopen retains failure and story position',restored['sceneIds']==['yard'] and restored['course']['answers']['yard0']==first
          and restored['positions'][ep]['paragraph']==at and restored['lastEpisode']==ep and p.evaluate("localStorage.vp_living_20")=='{broken')
    p.locator(f'[data-paragraph="{at}"]:focus').wait_for()
    p.wait_for_function("i=>Math.abs(document.querySelector('[data-paragraph=\"'+i+'\"]').getBoundingClientRect().top)<140",arg=at)
    check('Telegram resumes after the gate',fits(p) and p.get_by_role('button',name='Рассмотреть улицу').is_visible()
          and p.evaluate('Telegram.WebApp.BackButton.visible'))
    p.evaluate('Telegram.WebApp.BackButton.press()')
    check('Telegram BackButton returns to one next step',single(p) and not p.evaluate('Telegram.WebApp.BackButton.visible'))
    # An unreadable current save must not be overwritten on startup or navigation.
    p.evaluate("localStorage.setItem('vp_app_30','{damaged-current')")
    p.close()
    p=reopen()
    p.locator('.next-step button').tap()
    check('unreadable current data preserved',p.evaluate('localStorage.vp_app_30')=='{damaged-current'
          and p.evaluate('localStorage.vp_living_20')=='{broken' and 'не перезаписывая данные' in p.inner_text('#storage'))
    ctx.close()

def quiz_checks(b,srv,finished):
    p=init(b,320)
    p.goto(url(srv));settled(p)
    p.evaluate('s=>localStorage.setItem("vp_app_30",JSON.stringify(s))',finished)
    p.reload();settled(p)
    def choices():
        return p.locator('#view button.vp-btn--full').all_inner_texts()
    seq(p,'Проверить себя')
    answers=choices()
    order=state(p)['course']['examOrder']
    seq(p,'Вернуться позже')
    p.reload();settled(p)
    seq(p,'Проверить себя')
    check('unanswered question retains order on reopen',len(answers)==3 and choices()==answers and fits(p))
    seq(p,'С любой стороны|Две|Нет, это выезд|Нет, его вынудили|Водитель машины|Снизить скорость или')
    first=state(p)['course']['exam']
    check('shuffled incorrect choices use stable IDs',first==[2,2,1,1,1,1] and 'Твой ответ · Две' in p.inner_text('#view'))
    seq(p,'Пройти заново')
    check('retry changes answer key positions',[r.index(1) for r in state(p)['course']['examOrder']]!=[r.index(1) for r in order])
    seq(p,'Со стороны тротуара|Одна|Нет, это выезд|Нет, его вынудили|Водитель машины|Снизить скорость или|К прогрессу')
    p.reload();settled(p)
    seq(p,'Мой путь')
    s=state(p)['course']
    check('retake retains initial result on mobile',s['firstExam']==first and s['exam']==[1]*6 and s['passed']
          and 'с первой попытки — 4 из 6' in p.inner_text('#view') and fits(p))
    dates=p.locator('.review-list [data-state=scheduled] .vp-meta').all_inner_texts()
    check('three distinct chapter dates in progress',len(set(dates))==3 and all(':' in t for t in dates)
          and 'новых примерах' in p.inner_text('#view'))
    p.locator('#nav button').nth(1).click()
    seq(p,'Уроки по темам')
    check('practice explains the new crossing and excludes archive and reminders',
          all(t in p.inner_text('#view') for t in ('За рулём у зебры','К метро','слева'))
          and not p.locator('a[href*="legacy.html"],.review-plan').count()
          and 'Повторение' not in p.inner_text('#view') and fits(p))
    seq(p,'Решить задачу о переходе|Подам сигнал')
    check('specific transfer feedback',p.locator('#feedback .answer-status[data-result=wrong] svg').count()==1
          and 'Сигнал не заменяет' in p.inner_text('#feedback') and fits(p))
    seq(p,'К прогрессу')
    p.locator('#nav button').nth(1).click()
    seq(p,'Решить задачу ещё раз|Тоже замедлюсь|К прогрессу')
    p.reload();settled(p)
    saved=state(p)
    check('practice correction keeps original answer and chapter results',saved['metro']['transfer']['first'] is False
          and saved['metro']['transfer']['last'] is True and saved['course']==s)
    p.context.close()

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
        seq(p,'Начать главу|Посмотреть во двор|Водитель|Решить ещё раз|Пешеход|Дальше|К пешеходам|Продолжить чтение|Рассмотреть улицу|Выбрать словами|По дальнему краю тротуара|Продолжить чтение|Дальше · Зимняя')
        seq(p,'Сесть рядом с отцом|Да, до начала|Дальше|Дождаться, когда отец|Продолжить чтение|Посмотреть глазами|Выбрать словами|На тротуаре перед|Решить за водителя|Подожду перед|Вернуться к поездке|Посмотреть налево|Выехать перед|Из-за нас водитель|Посмотреть, как поступил отец|Вернуться к разговору|Продолжить чтение|Дальше · Свободные')
        seq(p,'Подойти к переходу|К вопросу|Остаться на тротуаре|За руль синей|К вопросу|Снижу скорость|Продолжить путь к метро')
        check('safe driver answer returns to matching story','синий капот' in p.inner_text('.metro-return') and state(p)['metro']['driver']['last'] is True)
        seq(p,'Дальше · Сорок|Выглянуть на улицу|Водитель машины|Дальше|Нет, пропускаем|Продолжить чтение|Дальше · Триста')
        seq(p,'Посмотреть из окна|Выбрать словами|За фургоном, у дальнего|Дальше|Снижать скорость|Продолжить чтение|Дальше · Одиннадцать|Проверить перед стартом|Сначала должна|Продолжить чтение|Проследить за выездом|К пешеходам|Подождать перед|Проводить машину|Вернуться к Антону|Завершить главу')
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
        seq(p,'Повторить главу · 2 вопроса|Когда он пристегнётся')
        before=state(p)['course']
        shown=p.locator('#view button.vp-btn--full').all_inner_texts()
        seq(p,'Вернуться позже')
        p.reload();settled(p)
        seq(p,'Закончить повторение главы')
        check('spaced order stable and independent',before['examOrder']!=before['laterOrder'] and len(shown)==3
              and shown==p.locator('#view button.vp-btn--full').all_inner_texts() and before['firstLater']==[1])
        seq(p,'Водитель|К прогрессу')
        check('progress separates finished, ready and queued reviews',
              p.locator('.review-list li').evaluate_all("els=>els.map(el=>el.dataset.state)")==['done','ready','queued'])
        seq(p,'Повторить главу · 2 вопроса|При посадке|Нет, если манёвр|К прогрессу|Повторить главу · 2 вопроса|Сначала нужно убедиться|Всё равно нужно уступить')
        check('all six spaced review answers',state(p)['course']['later']==[1]*6)
        seq(p,'К прогрессу')
        check('all three pairs complete',p.locator('.review-list [data-state=done]').count()==3 and fits(p))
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
        telegram_story_checks(b,srv)
        scene_review_checks(b,srv)
        quiz_checks(b,srv,s)
        additional(b,srv,s)
        comprehensive(b,srv)
        metro_checks(b,srv)
        review_checks(b,srv)
        animated_checks(b,srv)
        b.close()
    srv.shutdown()
    print(f'BROWSER_CHECKS={checks}',flush=True)
if __name__=='__main__':run()
