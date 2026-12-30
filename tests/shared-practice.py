"""Shared training in disposable browser contexts only."""
import os
from playwright.sync_api import sync_playwright
from browser import ROOT, server, url, init, fits, settled


def run(browser, base, width):
    p = init(browser, width)
    p.set_default_timeout(3500)
    p.set_viewport_size(dict(width=width, height=568 if width == 320 else 844))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def click(name):
        p.get_by_role('button', name=name, exact=True).click()

    def profiles():
        return p.evaluate("""Object.fromEntries(Object.entries(localStorage)
            .filter(([k])=>k.includes(':s01.') || k.startsWith('vp_app') || k==='vp_last_chapter'))""")

    def answer():
        p.locator('.vp-label').first.click()
        click('Проверить')
        p.locator('#feedback').wait_for()
        assert fits(p)

    p.goto(base+'?readerTest=1&shared=1')
    p.get_by_role('button', name='Начать · 3 ситуации').wait_for()
    assert fits(p)
    p.goto(base+'?readerTest=1&chapter=s01.ch02')
    settled(p)
    p.evaluate("""async ()=>{
        const {loadChapter}=await import('./src/chapter-registry.mjs');
        const {testPrefix}=await import('./src/shared-practice.mjs');
        const t=Date.now()-10000;
        for(const id of ['s01.ch01','s01.ch03']){
            const ch=await loadChapter(id);
            let s=ch.store.restore(null,null,t);
            if(id==='s01.ch01')s.course.start=t-2*86400000;
            else{
                const point=ch.points[0],q=point.question;
                s=ch.store.answer(s,q.id,q.options.find(o=>o.id!==q.correctOptionId).id,t,'practice').state;
                ch.course.record(s.course,point.id,0,false);
            }
            ch.store.save(localStorage,s,testPrefix(id));
        }
    }""")
    click('Начать главу')
    p.locator('.yard-entry').first.click()
    p.get_by_text('Сесть за руль, пока Антон рядом', exact=True).click()
    click('Проверить')
    click('Продолжить чтение')
    line=p.locator('article [data-paragraph]:focus')
    bookmark=line.inner_text()
    click('Разделы')
    click('Мой путь')
    shared_map=p.locator('.skill-map').first
    shared_map.get_by_text('Выезд с АЗС').wait_for()
    shared_map.get_by_text('Водитель у пешеходного перехода').wait_for()
    assert shared_map.locator('li').count()==12
    assert fits(p)
    click('Практика')
    original=profiles()
    click('Начать · 3 ситуации')
    tasks=p.evaluate("JSON.parse(localStorage.vp_reader_test_shared).sessions[0].tasks")
    assert [t['kind'] for t in tasks]==['review','mistake','mistake'], tasks
    assert len({t['chapter'] for t in tasks})==3
    answer()
    click('Дальше')
    click('Подсказка · без зачёта')
    answer()
    p.reload()
    settled(p)
    click('Практика')
    click('Продолжить тренировку')
    p.locator('#feedback').wait_for()
    click('Дальше')
    answer()
    click('Завершить тренировку')
    assert fits(p)
    assert profiles()==original
    shared=p.evaluate('localStorage.vp_reader_test_shared')
    click('Вернуться к чтению')
    assert line.inner_text()==bookmark
    p.goto(base+'?readerTest=1&practiceReview=1')
    click('P0-01 · REVIEW')
    click('Начать · 3 ситуации')
    answer()
    click('‹ Проверка материалов')
    click('P0-02 · REVIEW')
    click('Начать · 3 ситуации')
    assert 'yellow-limit' in p.locator('#view').inner_text()
    answer()
    assert p.evaluate('localStorage.vp_reader_test_shared')==shared
    assert p.evaluate("!!localStorage['vp_review_practice-b-p0'] && !!localStorage['vp_review_practice-b-p0-02'] && !localStorage.vp_shared_practice_1")
    assert all(profiles()[k]==v for k,v in original.items())
    assert not errors, errors
    p.context.close()
    print(width, 'OK')


def diagnostic(browser, base):
    p = init(browser, 390)
    p.set_default_timeout(4500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def click(text):
        p.get_by_role('button', name=text, exact=True).click()

    def saved():
        return p.evaluate("localStorage['vp_reader_test_16_route_b:s01.ch16']")

    p.goto(base+'?readerTest=1&chapter=s01.ch16')
    settled(p)
    click('Начать главу')
    p.locator('.yard-entry').first.click()
    p.get_by_text('Остаться на месте до устранения отказа или сменить машину',exact=True).click()
    click('Проверить')
    click('Продолжить чтение')
    line=p.locator('article [data-paragraph]:focus')
    bookmark=line.inner_text()
    click('Разделы')
    click('Практика')
    original=saved()
    assert original
    click('Начать · 3 ситуации')
    p.get_by_text('Максу, его улица шире',exact=True).click()
    click('Проверить')
    assert 'Ширина улицы' in p.locator('#feedback').inner_text()
    first=p.evaluate("JSON.parse(localStorage.vp_reader_test_shared).sessions[0].answers[0]")
    click('Попробовать другой случай')
    assert 'Справа вместо улицы' in p.locator('#view').inner_text()
    assert fits(p)
    p.reload()
    settled(p)
    click('Практика')
    click('Продолжить тренировку')
    p.get_by_text('Водитель со стоянки',exact=True).click()
    click('Проверить')
    assert 'Без зачёта' in p.locator('#view').text_content()
    click('Дальше')
    for i in range(2):
        p.locator('.vp-label').first.click()
        click('Проверить')
        click('Дальше' if i==0 else 'Завершить тренировку')
    assert 'После разбора · 1' in p.locator('#view').inner_text()
    session=p.evaluate("JSON.parse(localStorage.vp_reader_test_shared).sessions[0]")
    assert session['answers'][0]==first and session['answers'][1]['guided']
    assert saved()==original
    click('Вернуться к чтению')
    assert line.inner_text()==bookmark
    assert not errors, errors
    p.context.close()
    print('390 diagnostic OK')


def risk_review(browser, base):
    p = init(browser, 390)
    p.set_default_timeout(4500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def click(text):
        p.get_by_role('button', name=text, exact=True).click()

    def record():
        return p.evaluate('JSON.parse(localStorage.vp_risk_review_v1)')

    p.goto(base+'?readerTest=1&practiceReview=1&risk=1')
    settled(p)
    p.get_by_role('heading', name='Предвидеть опасность').wait_for()
    p.wait_for_function("document.querySelector('#view img')?.naturalWidth>0")
    assert not p.locator('.vp-label,#feedback').count()
    assert not p.get_by_text('Подсказка',exact=False).count()
    assert fits(p)
    click('В · У ближнего угла фургона')
    assert record()=={'first':{'zone':'rear'}}
    assert not p.locator('#feedback').count()
    p.reload()
    settled(p)
    p.get_by_text('Сохранить скорость, пока полоса свободна',exact=True).click()
    click('Проверить')
    assert 'время реакции' in p.locator('#feedback').inner_text()
    first=record()['first']
    assert first=={'zone':'rear','action':'wait'}
    click('Повторить с другим обзором')
    assert p.locator('#view img').get_attribute('src').endswith('#visible')
    assert not p.locator('.vp-label,#feedback').count()
    click('Б · У дальнего угла фургона')
    p.get_by_text('Снизить скорость сейчас и при необходимости остановиться',exact=True).click()
    click('Проверить')
    assert record()=={'first':first,'repeat':{'zone':'front','action':'slow'}}
    assert fits(p)
    assert p.evaluate("!localStorage.vp_reader_test_shared && !localStorage.vp_shared_practice_1 && !localStorage.vp_p0_review_sessions")
    click('К проверке материалов')
    click('Предвидеть опасность · REVIEW')
    assert record()['first']==first
    assert not errors, errors
    p.context.close()
    print('390 risk REVIEW OK')


def assessment_review(browser, base):
    p = init(browser, 390)
    p.set_default_timeout(4500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def click(text):
        p.get_by_role('button', name=text, exact=True).click()

    def saved():
        return p.evaluate('JSON.parse(localStorage.vp_assessment_review_v1)')

    p.goto(base+'?readerTest=1&assessment=1')
    settled(p)
    assert not p.get_by_text('Независимая проверка',exact=False).count()
    assert not p.evaluate('localStorage.vp_assessment_review_v1')
    p.goto(base+'?readerTest=1&practiceReview=1&assessment=1')
    settled(p)
    click('Начать проверку')
    questions=p.evaluate("async ()=> (await import('./docs/assessment-review/bank.mjs')).questions")
    before=p.evaluate("Object.entries(localStorage).filter(([k])=>k!=='vp_assessment_review_v1')")
    for i,question in enumerate(questions):
        if i==2:
            mid=saved()
            p.reload()
            settled(p)
            click('Продолжить проверку')
            assert saved()==mid
        p.get_by_role('heading', name=question['question'],exact=True).wait_for()
        assert fits(p)
        assert not p.locator('#feedback').count()
        page=p.locator('#view').inner_text()
        assert 'Подсказка' not in page and 'Правильный ответ' not in page
        assert all(q['explanation'] not in page for q in questions)
        assert all(q['skill'] not in page for q in questions)
        click(question['options'][1 if i==0 else 0])
    assert saved()['firstExam']==[2]+[1]*(len(questions)-1)
    results=p.locator('#view').inner_text()
    assert all(q['explanation'] in results and q['rule'] in results for q in questions)
    assert '6 из 7' in results
    assert fits(p)
    assert before==p.evaluate("Object.entries(localStorage).filter(([k])=>k!=='vp_assessment_review_v1')")
    click('К проверке материалов')
    click('Разобрать ответы')
    assert saved()['firstExam'][0]==2
    assert not errors, errors
    p.context.close()
    print('390 assessment REVIEW OK')


if __name__ == '__main__':
    site=server(ROOT)
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            assessment_review(b,url(site))
            risk_review(b,url(site))
            diagnostic(b,url(site))
            for width in (320,390):
                run(b,url(site),width)
            b.close()
    finally:
        site.shutdown()
        site.server_close()
