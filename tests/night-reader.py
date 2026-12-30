"""Local-only reader check for the new chapters. Run in fresh contexts."""
import json
from playwright.sync_api import sync_playwright
from browser import ROOT, server, url, init, fits


def check(browser, base, width, number):
    chapter = f's01.ch{number:02d}'
    key = f'vp_reader_test_{number}_route_b:' + chapter
    content = json.loads((ROOT / f'content/chapter-{number:02d}.json').read_text(encoding='utf-8-sig'))
    questions = {q['id']: q for q in content['questions']}
    course = json.loads((ROOT / f'content/course-{number:02d}.mjs').read_text(encoding='utf-8-sig').split('export default ')[1].strip().rstrip(';'))
    page = init(browser, width)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)

    def click(text):
        page.get_by_role('button', name=text, exact=True).click()

    def save():
        return page.evaluate('key=>JSON.parse(localStorage.getItem(key))', key)

    def heading(text):
        page.get_by_role('heading', name=text, exact=True).wait_for()
        assert fits(page), text

    def choose(q, index):
        page.get_by_text(next(o['text'] for o in q['options'] if o['id']==f'opt{index+1}'), exact=True).click()
        click('Проверить')
        page.locator('#feedback').wait_for()
        assert fits(page)

    def diagram():
        page.locator('#view img.vp-media').evaluate('img=>img.decode()')
        assert fits(page)

    page.goto(base + '?chapter=' + chapter)
    heading(content['chapter']['title'])
    assert page.evaluate("localStorage.vp_last_chapter") == chapter
    page.goto(base + '?readerTest=1')
    heading('До субботы')
    click('Тест · Перейти к главе 2')
    heading('Вечерняя группа')
    earlier = page.evaluate('JSON.stringify(localStorage)')
    click('Тест · Перейти к главе ' + str(number))
    heading(content['chapter']['title'])
    click('Начать главу')
    markers = 0
    for i, episode in enumerate(content['episodes']):
        if i:
            click('Дальше · ' + episode['title'])
        heading(episode['title'])
        body = episode['body'].split('\n\n')
        for scene in course['scenes']:
            if scene[4] != episode['id']:
                continue
            q = questions[scene[7]['questionId']]
            gate = page.locator('article .yard-entry').last
            assert gate.evaluate("el=>el.previousElementSibling.closest('figure')?.previousElementSibling.textContent ?? el.previousElementSibling.textContent") == scene[5]
            gate.click()
            heading(scene[2])
            if q.get('diagram'):
                diagram()
            assert not page.locator('#feedback').count()
            choose(q, 1 if width == 390 else 0)
            click('А что, если…?')
            choose(questions[q['followUpId']], 0)
            click('Продолжить чтение')
            pos = body.index(scene[5]) + 1
            line = page.locator(f'article [data-paragraph="{pos}"]:focus')
            line.wait_for()
            assert line.inner_text() == body[pos]
            snapshot = save()
            assert snapshot['positions'][episode['id']]['paragraph'] == pos
            assert snapshot['course']['answers'][scene[0]+'0']['first'] == (width == 320)
            assert snapshot['learning']['events'][-1]['mode'] == 'hinted'
            page.reload()
            heading(content['chapter']['title'])
            click('Продолжить чтение')
            line.wait_for()
            assert save() == snapshot
        assets = [a for a in content['assets'] if a['episodeId'] == episode['id']]
        figures = page.locator('article figure')
        assert figures.count() == len(assets)
        for index, asset in enumerate(assets):
            figure = figures.nth(index)
            if asset['status'] == 'pending':
                assert figure.locator('figcaption').inner_text() == asset['placeholder']
            else:
                image = figure.locator('img')
                image.scroll_into_view_if_needed()
                page.wait_for_function(
                    'src => Array.from(document.images).some(img => '
                    'img.getAttribute("src") === src && img.complete && img.naturalWidth > 0)',
                    arg=asset['src'])
                assert image.get_attribute('src') == asset['src']
                assert image.get_attribute('alt') == asset['alt']
                assert figure.evaluate('f => f.previousElementSibling.textContent') == asset['afterParagraph']
                assert image.evaluate('''img => {
                    const r = img.getBoundingClientRect();
                    return r.width > 0 && r.left >= 0 && r.right <= innerWidth &&
                        Math.abs(r.height - r.width * img.naturalHeight / img.naturalWidth) < 1;
                }''')
                assert image.evaluate('img => [img.naturalWidth, img.naturalHeight]') == [asset['width'], asset['height']]
                image.click()
                enlarged = page.locator('dialog[open] img')
                assert enlarged.evaluate('img => img.src') == image.evaluate('img => img.src')
                enlarged.evaluate('img => img.decode()')
                assert enlarged.bounding_box()['width'] > image.bounding_box()['width']
                click('Закрыть')
                assert not page.locator('dialog[open]').count()
            markers += 1
    assert markers == len(content['assets'])
    click('Завершить главу')
    click('Проверить себя')
    exam = course['exam']
    for attempt in range(2):
        for i, row in enumerate(exam):
            heading(row[0])
            if course['diagrams']:
                diagram()
            assert not page.locator('#feedback,.vp-feedback').count()
            if i == 2 and not attempt:
                state = save()
                page.reload()
                click('Продолжить проверку')
                heading(row[0])
                assert state == save()
            click(row[2 if not attempt and width == 390 else 1])
        heading(f'{0 if not attempt and width == 390 else len(exam)} из {len(exam)}')
        if not attempt:
            click('Пройти заново')
    final = save()
    assert final['course']['firstExam'] == [2 if width == 390 else 1]*len(exam)
    assert final['course']['exam'] == [1]*len(exam)
    assert final['course']['answers'] == snapshot['course']['answers']
    assert not any(e['mode']=='hinted' and e.get('credited') for e in final['learning']['events'])
    plan = final['learning']['reviewPlan']
    if width == 390:
        assert {questions[x['questionId']]['reviewDays'] for x in plan['items']} == {1,3,7}
        for day in (1, 3, 7):
            page.evaluate('t=>{Date.now=()=>t}', plan['at']+day*86400000+1)
            click('Практика')
            click('Повторить тему')
            heading('Повторение по темам')
            for _ in range(len(questions)):
                q = next(q for q in questions.values() if page.get_by_text(q['question'],exact=True).count())
                choose(q, 0)
                if q.get('reviewDays') == day:
                    break
                click('Далее')
            else:
                raise AssertionError(day)
    saved_chapter = save()
    page.reload()
    heading(content['chapter']['title'])
    assert save() == saved_chapter
    click('Тест · Перейти к главе 1')
    heading('До субботы')
    assert all(page.evaluate('k=>localStorage.getItem(k)',k)==v for k,v in json.loads(earlier).items())
    click('Тест · Перейти к главе ' + str(number))
    heading(content['chapter']['title'])
    assert save() == saved_chapter
    if course.get('tickets'):
        click('Экзамен')
        seen = set()
        for index, ticket in enumerate(course['tickets'], 1):
            name = f'Билет {index}'
            tid = chapter + '.' + ticket['id']
            click(name)
            assert len(ticket['items']) == 20
            for position, (bank, item) in enumerate(ticket['items']):
                path = ROOT / f'content/course-{bank:02d}.mjs'
                row = json.loads(path.read_text(encoding='utf-8-sig').split('export default ')[1].strip().rstrip(';'))['exam'][item-1]
                assert row[0] not in seen
                seen.add(row[0])
                heading(row[0])
                diagram()
                assert not page.get_by_text('Правильный ответ ·', exact=False).count()
                if position == 10:
                    mid = save()
                    page.reload()
                    click('Экзамен')
                    click(name)
                    heading(row[0])
                    assert save() == mid
                click(row[2 if position == index else 1])
            heading('19 из 20')
            assert page.get_by_text('Правильный ответ ·', exact=False).count() == 20
            click('К билетам')
            state = save()
            assert state['course']['tickets'][tid]['firstExam'][index] == 2
        page.reload()
        heading(content['chapter']['title'])
        state = save()
        for key_id, t in state['course'].pop('tickets').items():
            assert len(t['firstExam']) == 20 and t['exam'] == t['firstExam']
        saved_chapter['course'].pop('tickets')
        assert state == saved_chapter
    assert not errors, errors
    page.context.close()
    print('PASS', number, width, len(course['scenes']), len(exam), markers, flush=True)


if __name__ == '__main__':
    import sys
    site = server(ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for width in (320,390):
                check(browser, url(site), width, int(sys.argv[1]))
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
