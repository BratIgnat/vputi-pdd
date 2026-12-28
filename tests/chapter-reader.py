"""Targeted check for the local reader switch and isolated chapter saves."""
import json, os
from playwright.sync_api import sync_playwright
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

    p.goto(base+'?chapter=s01.ch02')
    home('До субботы')
    assert not p.get_by_text('Перейти к главе', exact=False).count()
    original = p.evaluate('localStorage.vp_app_30')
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
    assert p.locator('article figcaption').count() == 2 and not p.locator('article img').count()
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
    config = json.loads((ROOT/'content/chapter-02-pilot.json').read_text(encoding='utf-8'))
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
    assert len(snapshot['course']['answers']) == 7
    assert len(snapshot['learning']['events']) == (14 if wrong else 7)
    click('Завершить главу')
    click('Проверить себя')
    assert fits(p)
    click('Тихая улица, полностью оборудованная машина' if wrong else 'Закрытая площадка, автомат с дополнительным тормозом')
    if wrong:
        home('0 из 1')
        click('Пройти заново')
        click('Закрытая площадка, автомат с дополнительным тормозом')
    home('1 из 1')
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
    assert course['firstExam'] == ([3] if wrong else [1])
    assert course['exam'] == [1] and course['passed']
    assert second['story']['readIds'] == [ep['id'] for ep in config['episodes']]
    assert saved('s01.ch01') == first
    p.reload()
    home('Вечерняя группа')
    assert json.loads(saved('s01.ch02')) == second
    click('Тест · Перейти к главе 1')
    home('До субботы')
    assert json.loads(saved('s01.ch01')) == data
    click('Продолжить чтение')
    p.locator('[data-paragraph="1"]:focus').wait_for()
    assert p.evaluate('localStorage.vp_app_30') == original
    assert not errors, errors
    p.context.close()
    print('PASS', width, '5 episodes, 7 choices, exact returns, reload, isolated saves, pilot exam')


if __name__ == '__main__':
    site = server(ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            for width in (320, 390):
                check_reader(browser, url(site), width)
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
