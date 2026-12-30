"""One local learner path, isolated review and the built-in final and tickets."""
import json
import os
from playwright.sync_api import sync_playwright
from browser import ROOT, server, url, init, fits, settled
from importlib import import_module
practice=import_module('shared-practice')
night=import_module('night-reader')
assessment_review,risk_review=practice.assessment_review,practice.risk_review


def path(browser, base):
    p = init(browser, 390)
    p.set_default_timeout(5000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    key = 'vp_reader_test_16_route_b:s01.ch16'

    def click(text):
        p.get_by_role('button', name=text, exact=True).click()

    def choose(text):
        p.get_by_text(text,exact=True).click()
        click('Проверить')
        p.locator('#feedback').wait_for()

    def profile():
        return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)

    def tabs(name):
        assert p.locator('#nav button').all_inner_texts()==['История','Практика','Мой путь','Экзамен']
        assert p.locator('#nav [aria-current=page]').inner_text()==name
        assert fits(p)

    p.goto(base+'?readerTest=1&chapter=s01.ch16')
    settled(p)
    tabs('История')
    click('Начать главу')
    p.locator('.yard-entry').first.click()
    choose('Остаться на месте до устранения отказа или сменить машину')
    click('Продолжить чтение')
    click('Дальше · С тыльной стороны')
    p.locator('.yard-entry').first.click()
    choose('Максу, его улица шире')
    assert 'справа' in p.locator('#feedback').inner_text()
    click('А что, если…?')
    choose('Водитель со стоянки')
    click('Продолжить чтение')
    line=p.locator('article [data-paragraph]:focus')
    bookmark=line.inner_text()
    click('Разделы')
    click('Мой путь')
    tabs('Мой путь')
    row=p.locator('[data-skill=B118]')
    row.wait_for()
    assert row.get_attribute('data-status')=='repair'
    assert not p.locator('.skill-list').get_by_text('У киоска',exact=True).count()
    click('Практика')
    tabs('Практика')
    before=profile()
    assert [x['mode'] for x in before['learning']['events']]==['practice','practice','hinted']
    assert before['story']['answers']['s01.ch16.q02']=='opt3'
    p.wait_for_function("!document.querySelector('#view').textContent.includes('Собираем ситуации')")
    click('Начать · 3 ситуации')
    tasks=p.evaluate("JSON.parse(localStorage.vp_reader_test_shared).sessions[0].tasks")
    assert tasks[0]['id']=='s01.ch06.q04',tasks
    assert len({t['id'] for t in tasks})==3
    assert not any(t['id'].startswith('s01.ch16.q02') for t in tasks)
    choose('Костя')
    click('Дальше')
    for i in range(2):
        p.locator('.vp-label').first.click()
        click('Проверить')
        click('Дальше' if not i else 'Завершить тренировку')
    assert profile()==before
    assert not p.evaluate("localStorage['vp_reader_test_6_route_b:s01.ch06']")
    click('Мой путь')
    row.wait_for()
    assert row.get_attribute('data-status')=='studied'
    click('Практика')
    p.get_by_text('Общая тренировка',exact=True).wait_for()
    assert 'Ошибки исправлены' in p.locator('.mistakes').inner_text()
    click('История')
    click('Продолжить чтение')
    assert line.inner_text()==bookmark
    assert profile()==before
    click('Разделы')
    click('Экзамен')
    tabs('Экзамен')
    assert not p.get_by_text('Экзамен · REVIEW',exact=True).count()
    original=p.evaluate("Object.entries(localStorage).filter(([k])=>k.startsWith('vp_reader_test'))")
    p.goto(base+'?readerTest=1&practiceReview=1')
    settled(p)
    for name in ['P0-01','P0-02']:
        click(name+' · REVIEW')
        click('Начать · 3 ситуации')
        p.locator('.vp-label').first.click()
        click('Проверить')
        click('‹ Проверка материалов')
    click('Предвидеть опасность · REVIEW')
    assert p.locator('#nav [aria-current=page]').text_content()=='Практика'
    click('‹ Проверка материалов')
    click('Экзамен · REVIEW')
    click('Начать проверку')
    assert p.locator('#nav [aria-current=page]').text_content()=='Экзамен'
    assert original==p.evaluate("Object.entries(localStorage).filter(([k])=>k.startsWith('vp_reader_test'))")
    assert not errors,errors
    p.context.close()
    print('390 learner · 4 tabs · B118 repair → studied · bookmark OK · REVIEW isolated')


def legacy(browser,base):
    p=init(browser,390)
    p.goto(base+'?readerTest=1')
    settled(p)
    key='vp_reader_test_1:s01.ch01'
    old=json.loads((ROOT/'tests/fixtures/state-6.0.json').read_text(encoding='utf8'))
    p.evaluate("([key,state])=>localStorage.setItem(key,JSON.stringify(state))",[key,old])
    p.reload()
    settled(p)
    for tab in ['Мой путь','Практика','История']:
        p.get_by_role('button',name=tab,exact=True).click()
        assert fits(p)
    state=p.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    assert state['story']['readIds']==old['story']['readIds']
    assert state['course']['answers']==old['course']['answers']
    assert not state['learning']['events']
    p.context.close()
    print('390 legacy 6.0 · one episode · three scene answers preserved')


if __name__=='__main__':
    site=server(ROOT)
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            path(b,url(site))
            legacy(b,url(site))
            risk_review(b,url(site))
            assessment_review(b,url(site))
            night.check(b,url(site),390,16)
            print('390 chapter 16 · first 0/10, retry 10/10 · both tickets 19/20')
            b.close()
    finally:
        site.shutdown()
        site.server_close()
