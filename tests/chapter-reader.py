"""Targeted check for the local reader switch and isolated chapter saves."""
import json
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
        return p.evaluate("id=>localStorage.getItem('vp_reader_test_1:'+id)", chapter)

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
    home('До звонка')
    p.wait_for_function('document.querySelector("article img")?.naturalWidth > 0')
    p.locator('.yard-entry', has_text='Ответить преподавателю').click()
    home('У доски')
    wrong = width == 320
    p.get_by_text('Для велосипедистов' if wrong else 'Для пешеходов', exact=True).click()
    click('Проверить')
    p.locator('#feedback:focus').wait_for()
    assert fits(p)
    click('Продолжить чтение')
    p.locator('[data-paragraph="2"]:focus').wait_for()
    assert fits(p)
    click('Завершить главу')
    click('Проверить себя')
    assert fits(p)
    click('Пешеход' if wrong else 'Водитель')
    if wrong:
        home('0 из 1')
        click('Пройти заново')
        click('Водитель')
    home('1 из 1')
    click('К прогрессу')
    home('Мой путь')
    for section in ['Практика', 'Экзамен', 'История']:
        click(section)
        home(section if section != 'История' else 'Вечерняя группа')
        if wrong and section == 'Практика':
            assert 'Осталось разобрать · 1' in p.locator('.mistakes').inner_text()
            click('Разобрать ситуацию')
            p.get_by_text('Для пешеходов', exact=True).click()
            click('Проверить')
            click('Назад')
            home('Практика')
            assert 'Ошибки исправлены' in p.locator('.mistakes').inner_text()
    second = json.loads(saved('s01.ch02'))
    course = second['course']
    assert course['answers']['s01.ch02.role0'] == dict(first=not wrong, last=not wrong, count=1)
    if wrong:
        assert course['sceneReviews']['s01.ch02.role0']['correct']
        assert second['story']['answers']['s01.ch02.q01'] == 'opt2'
    assert course['firstExam'] == ([2] if wrong else [1])
    assert course['exam'] == [1] and course['passed']
    assert second['story']['readIds'] == ['s01.ch02.ep01']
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
    print('PASS', width, 'reader, task, exam, reload, exact bookmark, isolated saves')


if __name__ == '__main__':
    site = server(ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for width in (320, 390):
                check_reader(browser, url(site), width)
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
