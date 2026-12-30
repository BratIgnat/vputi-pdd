"""Targeted check for the local reader switch and isolated chapter saves."""
import json, os
from playwright.sync_api import sync_playwright
from chapter_final import FINAL
from browser import ROOT, server, url, init, fits, settled, seq



def check_reader(browser, base, width):
    p = init(browser, width)
    p.set_default_timeout(4500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_viewport_size(dict(width=width, height=568 if width == 320 else 844))

    def click(text):
        p.get_by_role('button', name=text, exact=True).click()

    def saved(chapter):
        prefix = 'vp_reader_test_2:' if chapter == 's01.ch02' else 'vp_reader_test_1:'
        return p.evaluate("key=>localStorage.getItem(key)", prefix + chapter)

    def home(title):
        p.get_by_role('heading', name=title, exact=True).wait_for()
        assert fits(p)

    p.goto(base)
    home('До субботы')
    assert not p.get_by_text('Перейти к главе', exact=False).count()
    seq(p, 'Начать главу|Посмотреть во двор|Водитель|Дальше|К пешеходам|Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    click('Оглавление')
    original = p.evaluate('localStorage.vp_app_30')
    click('Глава 2 · Вечерняя группа')
    home('Вечерняя группа')
    click('Начать главу')
    p.locator('.yard-entry').first.click()
    p.get_by_text('Сесть за руль, пока Антон рядом', exact=True).click()
    click('Проверить')
    click('Продолжить чтение')
    line = p.locator('article [data-paragraph]:focus')
    line.wait_for()
    bookmark = line.inner_text()
    click('Разделы')
    click('Практика')
    click('История')
    click('Продолжить чтение')
    line.wait_for()
    assert line.inner_text() == bookmark
    click('Оглавление')
    before = p.evaluate("localStorage.getItem('vp_app_30:s01.ch02')")
    assert json.loads(before)['course']['answers']['s01.ch02.start0']['first'] is False
    p.goto(base)
    line.wait_for()
    assert line.inner_text() == bookmark and fits(p)
    click('Оглавление')
    click('Глава 1 · До субботы')
    home('До субботы')
    assert p.evaluate('localStorage.vp_app_30') == original
    click('Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    assert json.loads(original)['course']['answers']['yard0']['first'] is False
    second_user = p.evaluate("localStorage.getItem('vp_app_30:s01.ch02')")
    assert second_user == before and json.loads(second_user)['chapterId'] == 's01.ch02'
    assert p.evaluate('localStorage.vp_last_chapter') == 's01.ch01'
    assert p.evaluate("Object.keys(localStorage).every(k=>!k.startsWith('vp_reader_test_'))")
    p.goto(base+'?readerTest=1')
    settled(p)
    seq(p, 'Начать главу|Посмотреть во двор|Водитель|Дальше|К пешеходам|Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    click('Оглавление')
    first = saved('s01.ch01')
    data = json.loads(first)
    assert data['positions']['s01.ch01.ep01']['paragraph'] == 1
    assert data['course']['answers']['yard0']['first'] is False
    click('Тест · Перейти к главе 2')
    home('Вечерняя группа')
    click('Начать главу')
    home('Второй стул')
    def illustrations(*numbers):
        images = p.locator('article figure img')
        assert images.count() == len(numbers) and not p.locator('article figcaption').count()
        for index, number in enumerate(numbers):
            image = images.nth(index)
            image.scroll_into_view_if_needed()
            asset = config['assets'][number-1]
            # Chromium 134 can reject decode() before the lazy request starts.
            p.wait_for_function(
                'src => [...document.querySelectorAll("article figure img")].some(img => '
                'img.getAttribute("src") === src && img.complete && img.naturalWidth > 0)',
                arg=asset['src'])
            image.evaluate('img=>img.decode()')
            assert image.get_attribute('src') == f'assets/chapter-02/ch02-{number:02}.webp'
            assert image.evaluate('img=>img.closest("figure").previousElementSibling.textContent') == asset['afterParagraph']
            assert image.evaluate('''img=>{
                const r=img.getBoundingClientRect();
                return r.left>=0 && r.right<=innerWidth+0.5 && r.width>0 &&
                  Math.abs(r.height-r.width*img.naturalHeight/img.naturalWidth)<1 &&
                  img.naturalWidth===+img.getAttribute("width") && img.naturalHeight===+img.getAttribute("height");
            }''')
            if number in (6, 7):
                image.click()
                pane = p.locator('dialog.book-detail[open] .book-pan')
                pane.wait_for()
                assert pane.evaluate('el=>el.scrollWidth>=2*innerWidth && el.scrollLeft>0')
                if number == 6:
                    p.keyboard.press('Escape')
                else:
                    click('Закрыть')
                pane.wait_for(state='detached')
                assert fits(p) and image.evaluate('img=>img.parentElement===document.activeElement')

    config = json.loads((ROOT/'content/chapter-02-pilot.json').read_text(encoding='utf-8'))
    illustrations(1, 2)
    after = 'Из кабинета вышла соседка. В одной руке она несла туфли, в другой — телефон.'
    assert not p.get_by_text(after, exact=True).count()
    p.locator('.yard-entry', has_text='Можно ли принять предложение Антона?').click()
    home('Предложение Антона')
    wrong = width == 390
    right = 'Отложить первое трогание до занятия на площадке'
    p.get_by_text('Сесть за руль, пока Антон рядом' if wrong else right, exact=True).click()
    click('Проверить')
    feedback = p.locator('#feedback:focus')
    feedback.wait_for()
    assert fits(p) and 'Ключи у Антона' in feedback.inner_text()
    for info in ['зеркало заднего вида', 'дублирующая педаль тормоза', 'педаль сцепления']:
        assert info in feedback.inner_text()
    if wrong:
        assert 'Справа у него нет тормоза' in feedback.inner_text()
        click('А что, если…?')
        home('А что, если…?')
        p.get_by_text('Нет, первое трогание придётся отложить', exact=True).click()
        click('Проверить')
        feedback.wait_for()
        assert 'дополнительная педаль тормоза' in feedback.inner_text() and fits(p)
    click('Продолжить чтение')

    def check_bookmark():
        line = p.locator('article [data-paragraph]:focus')
        line.wait_for()
        assert line.inner_text() == after and fits(p)
        assert line.bounding_box()['y'] >= p.locator('#header').bounding_box()['height'] - 1
        data = json.loads(saved('s01.ch02'))
        assert data['positions']['s01.ch02.ep01']['paragraph'] == int(line.get_attribute('data-paragraph'))
        assert data['course']['answers']['s01.ch02.start0']['first'] is not wrong
        if wrong:
            assert [(e['optionId'],e['mode']) for e in data['learning']['events']] == [('opt1','practice'),('no','hinted')]
        return data

    before = check_bookmark()
    p.reload()
    home('Вечерняя группа')
    click('Тест · Перейти к главе 1')
    home('До субботы')
    assert saved('s01.ch01') == first
    click('Тест · Перейти к главе 2')
    home('Вечерняя группа')
    click('Продолжить чтение')
    assert check_bookmark() == before
    # Monday was tested with and without the optional variation. Follow the
    # manuscript across the two double gates and check each saved return line.
    prompts = {q['id']: q for q in config['questions']}
    decisions = [
        (2, 40, 'documents', 'Банк сообщает о платеже'),
        (2, 47, 'belts', None),
        (3, 42, 'phone', None),
        (3, 96, 'sobriety', None),
        (4, 40, 'wiper', 'Разрешения продолжать движение она не даёт'),
        (5, 87, 'fatigue', None),
    ]
    corrections = [right]
    day = 1
    for number, (episode, anchor, scene, mistake) in enumerate(decisions, 2):
        ep = config['episodes'][episode-1]
        if day != episode:
            click('Дальше · '+ep['title'])
            home(ep['title'])
            day = episode
        lines = ep['body'].split('\n\n')
        gate = p.locator('article .yard-entry').last
        assert gate.evaluate('el=>el.previousElementSibling.textContent') == lines[anchor]
        assert not p.locator(f'article [data-paragraph="{anchor+1}"]').count()
        gate.click()
        q = prompts[f's01.ch02.q{number:02}']
        p.get_by_role('heading', name=q['question'], exact=True).wait_for()
        assert fits(p) and not p.locator('#feedback').count()
        correct = next(o for o in q['options'] if o['id'] == q['correctOptionId'])
        incorrect = wrong and bool(mistake)
        selected = q['options'][1] if incorrect else correct
        p.get_by_text(selected['text'], exact=True).click()
        click('Проверить')
        feedback.wait_for()
        assert fits(p) and q['feedback'] in feedback.inner_text()
        if incorrect:
            assert mistake in feedback.inner_text()
            corrections.append(correct['text'])
        if width == 390:
            click('А что, если…?')
            v = prompts[q['followUpId']]
            p.get_by_role('heading', name=v['question'], exact=True).wait_for()
            assert fits(p)
            p.get_by_text(next(o['text'] for o in v['options'] if o['id']==v['correctOptionId']), exact=True).click()
            click('Проверить')
            feedback.wait_for()
            assert v['feedback'] in feedback.inner_text() and fits(p)
        click('Продолжить чтение')
        line = p.locator(f'article [data-paragraph="{anchor+1}"]:focus')
        line.wait_for()
        assert line.inner_text() == lines[anchor+1] and fits(p)
        snapshot = json.loads(saved('s01.ch02'))
        assert snapshot['positions'][ep['id']]['paragraph'] == anchor+1
        assert snapshot['story']['answers'][q['id']] == selected['id']
        assert snapshot['course']['answers'][f's01.ch02.{scene}0'] == dict(first=not incorrect,last=not incorrect,count=1)
        if width == 390:
            assert snapshot['learning']['events'][-1]['mode'] == 'hinted'
            p.reload()
            home('Вечерняя группа')
            click('Продолжить чтение')
            line.wait_for()
            assert line.inner_text() == lines[anchor+1] and json.loads(saved('s01.ch02')) == snapshot
            y = line.bounding_box()['y'] - p.locator('#header').evaluate('el=>el.getBoundingClientRect().bottom')
            assert -1 <= y < 32, (scene,y)
        assert saved('s01.ch01') == first
        if scene in ('belts', 'sobriety', 'wiper', 'fatigue'):
            illustrations(*{2:(3,), 3:(4,5), 4:(6,), 5:(7,)}[episode])
    assert len(snapshot['course']['answers']) == 7
    assert len(snapshot['learning']['events']) == (14 if wrong else 7)
    click('Завершить главу')
    click('Проверить себя')
    errors_by_question = {
        2: 'Начать движение по командам мастера с заднего сиденья',
        3: 'Кассовый чек на покупку прицепа',
        5: 'Передать управление, если владелец указан в полисе ОСАГО',
        6: 'Система без рук исключает отвлечение, можно спокойно продолжать разговор',
    } if wrong else {}
    first_final = [1,2,2,1,3,3,1,1] if wrong else [1]*8

    def exam_attempt(mistakes):
        for index,(answer,_) in enumerate(FINAL,1):
            buttons = p.locator('#view section button')
            assert buttons.count() == 3 and fits(p)
            assert not p.locator('#feedback,.rule-card').count()
            assert 'Правильный ответ' not in p.locator('#view').inner_text()
            if index == 5:
                attempt = json.loads(saved('s01.ch02'))['course']
                assert len(attempt['exam']) == 4
                order = buttons.all_text_contents()
                p.reload()
                home('Вечерняя группа')
                click('Продолжить проверку')
                assert buttons.all_text_contents() == order
                assert json.loads(saved('s01.ch02'))['course'] == attempt
            click(mistakes.get(index,answer))
        home(f'{8-len(mistakes)} из 8')
        results = p.locator('#view').inner_text()
        assert p.locator('details.rule-card').count()==8
        for answer,reason in FINAL:
            assert 'Правильный ответ · '+answer in results and reason in results
        assert fits(p)

    exam_attempt(errors_by_question)
    original_plan = json.loads(saved('s01.ch02'))['learning']['reviewPlan']
    if wrong:
        click('Пройти заново')
        exam_attempt({})
        assert 'Первая попытка · 4 из 8' in p.locator('#view').inner_text()
        for old in errors_by_question.values():
            assert 'В первый раз · '+old in p.locator('#view').inner_text()
    assert json.loads(saved('s01.ch02'))['learning']['reviewPlan'] == original_plan
    click('К прогрессу')
    home('Мой путь')
    for section in ['Практика', 'Экзамен', 'История']:
        click(section)
        home(section if section != 'История' else 'Вечерняя группа')
        if wrong and section == 'Практика':
            # Practice recommends the most recent unresolved mistake first.
            for i, correction in enumerate(reversed(corrections)):
                assert f'Осталось разобрать · {len(corrections)-i}' in p.locator('.mistakes').inner_text()
                click('Разобрать ситуацию')
                p.get_by_text(correction, exact=True).click()
                click('Проверить')
                click('Назад')
                home('Практика')
            assert 'Ошибки исправлены' in p.locator('.mistakes').inner_text()
    second = json.loads(saved('s01.ch02'))
    course = second['course']
    assert course['answers']['s01.ch02.start0'] == dict(first=not wrong, last=not wrong, count=1)
    if wrong:
        assert course['sceneReviews']['s01.ch02.start0']['correct']
        assert second['story']['answers']['s01.ch02.q01'] == 'opt1'
    assert course['answers'] == snapshot['course']['answers']
    assert second['story']['answers'] == snapshot['story']['answers']
    assert course['firstExam'] == first_final
    assert course['exam'] == [1]*8 and not course['passed']
    assert second['story']['readIds'] == [ep['id'] for ep in config['episodes']]
    assert saved('s01.ch01') == first
    p.reload()
    home('Вечерняя группа')
    assert json.loads(saved('s01.ch02')) == second
    if width == 390:
        # Advance only this isolated context. Opening practice must not reveal future cases.
        p.evaluate('t => {Date.now=()=>t}', original_plan['at']+86400001)
        click('Практика')
        click('Повторить тему')
        home('Повторение по темам')
        today = [q for q in config['questions'] if q.get('reviewDays') == 1]
        for _ in range(3):
            current = next(q for q in config['questions'] if p.get_by_text(q['question'],exact=True).count())
            assert current.get('reviewDays',1)==1 and fits(p)
            p.get_by_text(next(o['text'] for o in current['options'] if o['id']==current['correctOptionId']),exact=True).click()
            click('Проверить')
            feedback.wait_for()
            if current in today:
                assert 'Отложенная проверка засчитана' in p.locator('#view').inner_text()
                break
            click('Далее')
        else:
            raise AssertionError('missing day-one review')
        after_review=json.loads(saved('s01.ch02'))
        assert after_review['story']==second['story'] and after_review['positions']==second['positions']
        # Restore an isolated pre-upgrade course with the old technical result.
        old = json.loads(saved('s01.ch02'))
        old['learning'].pop('reviewPlan')
        old['course'].pop('examVersion')
        old['course'].update(exam=[1],previous=[1],passed=True,firstExam=[1],examOrder=[[1,3,2]])
        p.evaluate("s=>localStorage.setItem('vp_reader_test_2:s01.ch02',JSON.stringify(s))",old)
        p.reload()
        click('Проверить себя')
        home('Перед проверкой')
        for q in config['questions']:
            if q.get('debrief'):
                assert q['debrief'] in p.locator('#view').inner_text()
        click('Начать проверку')
        p.get_by_role('button',name=FINAL[0][0],exact=True).wait_for()
        migrated=json.loads(saved('s01.ch02'))
        assert migrated['course']['exam']==[] and not migrated['course']['passed']
        assert migrated['story']==old['story'] and migrated['positions']==old['positions']
        assert migrated['course']['answers']==old['course']['answers']
        p.reload()
        home('Вечерняя группа')
    click('Тест · Перейти к главе 1')
    home('До субботы')
    assert json.loads(saved('s01.ch01')) == data
    click('Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    assert p.evaluate('localStorage.vp_app_30') == original
    assert p.evaluate("localStorage.getItem('vp_app_30:s01.ch02')") == second_user
    assert p.evaluate('localStorage.vp_last_chapter') == 's01.ch01'
    assert not errors, errors
    p.context.close()
    print('PASS', width, '5 episodes, 7 choices, exact returns, reload, isolated saves, eight questions, interruption, first result')


def check_book(browser, base, width):
    p = init(browser, width)
    p.set_default_timeout(5000)
    p.set_viewport_size(dict(width=width, height=568 if width == 320 else 844))
    def click(name):
        p.get_by_role('button', name=name, exact=True).click()
    def cover(name):
        p.get_by_role('heading', name=name, exact=True).wait_for()
        assert fits(p)

    p.goto(base)
    cover('До субботы')
    for n in range(2, 17):
        click('Оглавление')
        links = p.locator('details.toc button:not(.toc-row)')
        assert links.count() == 15 and fits(p)
        item = links.filter(has_text=f'Глава {n} · ')
        title = item.inner_text().split(' · ', 1)[1]
        item.click()
        cover(title)
        assert p.evaluate('localStorage.vp_last_chapter') == f's01.ch{n:02}'
    click('Начать главу')
    p.locator('article .yard-entry').first.click()
    p.locator('.vp-label').first.click()
    click('Проверить')
    click('Продолжить чтение')
    line = p.locator('article [data-paragraph]:focus')
    line.wait_for()
    bookmark = line.inner_text()
    key = 'vp_app_30:s01.ch16'
    saved = p.evaluate('k=>localStorage[k]',key)
    p.goto(base+'?readerTest=1&chapter=s01.ch03')
    cover('До первого поворота')
    p.goto(base)
    line.wait_for()
    assert line.inner_text() == bookmark and fits(p)
    assert p.evaluate('k=>localStorage[k]',key) == saved
    p.goto(base+'?chapter=s01.ch03')
    cover('До первого поворота')
    p.goto(base+'#chapter')
    cover('До субботы')
    p.goto(base)
    cover('До первого поворота')
    p.evaluate("localStorage.vp_last_chapter='unknown'")
    p.reload()
    cover('До субботы')
    p.context.close()
    print('PASS',width,'16 public chapters, direct links, isolated profiles, automatic bookmark')


if __name__ == '__main__':
    site = server(ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            for width in (320, 390):
                check_book(browser, url(site), width)
                check_reader(browser, url(site), width)
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
