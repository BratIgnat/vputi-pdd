"""Isolated test reader on one touch viewport. No installed profiles are used."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import ROOT, server, url, fits, settled


def run(browser, base):
    context = browser.new_context(viewport={'width': 390, 'height': 844},
                                  is_mobile=True, has_touch=True, reduced_motion='reduce')
    p = context.new_page()
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('https://telegram.org/**', lambda r: r.fulfill(body=""))
    p.add_init_script("""window.Telegram={WebApp:{BackButton:{
        onClick(fn){window.testBack=fn},show(){},hide(){}
    }}}""")

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def snapshot():
        return p.evaluate("Object.fromEntries(Object.entries(localStorage))")

    reset = button('Начать обучение заново')
    for query in ['', '?readerTest=1&practiceReview=1']:
        p.goto(base + query)
        settled(p)
        if not query:
            button('Настройки').tap()
        assert reset.count() == 0

    p.goto(base + '?readerTest=1&chapter=s01.ch16')
    settled(p)
    keys = p.evaluate("""async ()=>{
        const {chapters,loadChapter}=await import('./src/chapter-registry.mjs');
        const {profileKey,testPrefix,prepare}=await import('./src/shared-practice.mjs');
        const keys=[], t=Date.now()-10000;
        for(const id of Object.keys(chapters)){
            const ch=await loadChapter(id);
            let s=ch.store.restore(null,null,t);
            s=ch.store.position(s,ch.content.episodes[0].id,0);
            s.preferences={theme:'dark',readingSize:'large'};
            s.roadSound=false;
            s.roadMotion=false;
            const q=ch.content.questions.find(q=>q.options.some(o=>o.id!==q.correctOptionId));
            if(q)s=ch.store.answer(s,q.id,q.options.find(o=>o.id!==q.correctOptionId).id,t,'practice').state;
            ch.course.record(s.course,ch.points[0].id,0,false);
            s.course.start=t-2*86400000;
            s.course.exam=[1];
            ch.store.save(localStorage,s,testPrefix(id));
            keys.push(profileKey(id,true));
            localStorage.setItem(profileKey(id,false),'  ordinary '+id+'  ');
            localStorage.setItem('vp_p0_review_reader:'+id,'  review '+id+'  ');
        }
        const training=await prepare(localStorage,{test:true},t);
        training.start(t);
        const q=training.index.get(training.tasks[0].id).q;
        training.answer(q.options.find(o=>o.id!==q.correctOptionId).id,t);
        for(const key of ['vp_living_20','vp_shared_practice_1','vp_p0_review_sessions',
            'vp_review_practice-b-p0','vp_review_practice-b-p0-02','vp_review_practice-b-p0-03',
            'vp_assessment_review_v1','vp_risk_review_v1','vp_reader_test_unrelated','access','other']){
            localStorage.setItem(key,'  untouched '+key+'  ');
        }
        localStorage.setItem('vp_last_chapter','s01.ch12');
        return keys;
    }""")
    assert len(set(keys)) == 16
    p.reload()
    settled(p)
    button('Настройки').tap()
    reset.wait_for()
    before = snapshot()
    assert 'vp_reader_test_shared' in before
    for how in ('Отмена', 'Escape', 'BackButton'):
        reset.tap()
        assert p.locator('dialog[open] :focus').inner_text() == 'Отмена'
        assert fits(p)
        if how == 'Отмена':
            if os.getenv('RESET_PREVIEW'):
                p.screenshot(path=str(Path(os.environ['RESET_PREVIEW']) / 'reset-confirm.png'))
            p.keyboard.press('Tab')
            assert p.locator('dialog[open] :focus').inner_text() == 'Начать заново'
            p.keyboard.press('Shift+Tab')
            button(how).tap()
        elif how == 'Escape':
            p.keyboard.press('Escape')
        else:
            p.evaluate('window.testBack()')
        p.wait_for_function("document.activeElement?.textContent==='Начать обучение заново' && !document.querySelector('dialog[open]')")
        assert snapshot() == before

    reset.tap()
    button('Начать заново').tap()
    p.wait_for_url(base + '?readerTest=1')
    settled(p)
    start = button('Начать главу')
    start.wait_for()
    assert start.evaluate('e=>e===document.activeElement')
    assert fits(p)
    if os.getenv('RESET_PREVIEW'):
        p.screenshot(path=str(Path(os.environ['RESET_PREVIEW']) / 'reset-start.png'))
    p.reload()
    settled(p)
    assert start.is_visible()
    after = snapshot()
    assert 'vp_reader_test_shared' not in after
    assert {k:v for k,v in after.items() if k not in keys} == {
        k:v for k,v in before.items() if k not in keys and k != 'vp_reader_test_shared'}
    assert p.evaluate("""async keys=>{
        const {loadChapter}=await import('./src/chapter-registry.mjs');
        const {testPrefix,prepare}=await import('./src/shared-practice.mjs');
        for(const key of keys){
            const id=key.split(':')[1],ch=await loadChapter(id);
            const s=ch.store.load(localStorage,Date.now(),testPrefix(id));
            const fresh=ch.store.restore(null,null,Date.now());
            fresh.preferences={theme:'dark',readingSize:'large'};
            fresh.roadSound=false;
            fresh.roadMotion=false;
            if(JSON.stringify(s)!==JSON.stringify(fresh))throw Error('Stale profile '+id);
        }
        const practice=await prepare(localStorage,{test:true},Date.now());
        return !practice.pending&&!practice.previous&&practice.skills.every(s=>s.status==='new')
            &&practice.tasks.every(task=>task.kind==='practice');
    }""", keys)
    start.tap()
    p.locator('article [data-paragraph]').first.wait_for()
    assert fits(p) and not errors, errors
    context.close()
    print('PASS 390 × 844 · 16 profiles · cancel/Escape/BackButton · byte equality · fresh start after reload')


def public_mode(browser, base):
    context = browser.new_context(viewport={'width': 390, 'height': 844},
                                  is_mobile=True, has_touch=True, reduced_motion='reduce')
    origin = 'https://reader.example.invalid/'
    errors = []

    # Use a non-loopback origin for the browser, with all files served locally.
    def route(request):
        link = request.request.url
        if link.startswith(origin):
            request.fulfill(response=request.fetch(url=base + link[len(origin):]))
        elif link.startswith('https://telegram.org/'):
            request.fulfill(body='')
        else:
            request.abort()

    context.route('**/*', route)

    def launch(query=''):
        p = context.new_page()
        p.set_default_timeout(6000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(origin + query)
        settled(p)
        return p

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def ordinary():
        return p.evaluate("""Object.fromEntries(Object.entries(localStorage)
            .filter(([k])=>!k.startsWith('vp_reader_test_')&&k!=='vp_training_test_chapter'))""")

    def snapshot():
        return p.evaluate('Object.fromEntries(Object.entries(localStorage))')

    def test_state():
        return p.evaluate("JSON.parse(localStorage['vp_reader_test_1:s01.ch01'])")

    p = launch('?readerTest=1&practiceReview=1&risk=1&assessment=1')
    assert not p.get_by_text('REVIEW', exact=False).count()
    button('Настройки').tap()
    assert not button('Начать обучение заново').count()
    p.evaluate("""()=>{
        for(const k of ['vp_living_20','vp_shared_practice_1','vp_app_30:s01.ch02',
            'vp_p0_review_sessions','vp_risk_review_v1','vp_assessment_review_v1','other'])
            localStorage.setItem(k, '  original '+k+'  ');
    }""")
    before = ordinary()
    button('Включить тестовый режим').tap()
    p.wait_for_url(origin + '?trainingTest=1')
    button('Начать главу').wait_for()
    assert fits(p) and p.get_by_text('Тестовый режим', exact=True).is_visible()
    if os.getenv('RESET_PREVIEW'):
        p.screenshot(path=str(Path(os.environ['RESET_PREVIEW']) / 'training-start.png'))
    button('Начать главу').tap()
    for label in ('Посмотреть во двор', 'Водитель', 'Дальше', 'К пешеходам', 'Продолжить чтение'):
        p.locator('button, summary').filter(has_text=label).first.tap()
    p.locator('[data-paragraph="1"]:focus').wait_for()
    assert test_state()['course']['answers']['yard0']['first'] is False
    assert ordinary() == before
    p.close()

    p = launch()
    p.locator('article [data-paragraph]').first.wait_for()
    assert test_state()['course']['answers']['yard0']['first'] is False
    assert p.get_by_text('Тест', exact=True).is_visible()
    button('Настройки').tap()
    reset = button('Начать обучение заново')
    reset.wait_for()
    saved = snapshot()
    reset.tap()
    assert p.locator('dialog[open] :focus').inner_text() == 'Отмена'
    assert fits(p)
    if os.getenv('RESET_PREVIEW'):
        p.screenshot(path=str(Path(os.environ['RESET_PREVIEW']) / 'training-reset.png'))
    p.keyboard.press('Escape')
    p.locator('dialog[open]').wait_for(state='detached')
    assert reset.evaluate('e=>e===document.activeElement') and snapshot() == saved
    reset.tap()
    button('Начать заново').tap()
    p.wait_for_url(origin + '?trainingTest=1')
    button('Начать главу').wait_for()
    assert button('Начать главу').evaluate('e=>e===document.activeElement')
    p.reload()
    button('Начать главу').wait_for()
    state = test_state()
    assert not state['course']['answers'] and not state['positions'] and not state['learning']['events']
    assert ordinary() == before
    p.goto(origin + '?trainingTest=1&readerTest=1&practiceReview=1&risk=1&assessment=1')
    button('Начать главу').wait_for()
    assert not p.get_by_text('REVIEW', exact=False).count()
    button('Настройки').tap()
    button('Выйти из тестового режима').tap()
    p.wait_for_url(origin)
    button('Начать главу').wait_for()
    assert not p.get_by_text('Тестовый режим', exact=True).count()
    assert ordinary() == before and not errors, errors
    assert not p.evaluate("localStorage.getItem('vp_training_test_chapter')")
    context.close()
    print('PASS 390 × 844 · public training, reopen, cancel, reset, exit, isolated bytes, REVIEW blocked')


if __name__ == '__main__':
    site = server(ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            (public_mode if '--public' in sys.argv else run)(browser, url(site))
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
