"""One disposable phone profile, with a scene, a live session and a cross-chapter lookup."""
import os
from playwright.sync_api import sync_playwright
from browser import ROOT, server, url, init, fits, settled


def run(browser, base):
    p=init(browser,390)
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def click(name):
        p.get_by_role('button',name=name,exact=True).click()
    def snapshot():
        return p.evaluate('JSON.stringify(localStorage)')
    def choose(text):
        p.get_by_text(text,exact=True).click()
        click('Проверить')
        p.locator('#feedback').wait_for()

    p.goto(base+'?readerTest=1&chapter=s01.ch16')
    settled(p)
    click('Начать главу')
    p.locator('.yard-entry').first.click()
    choose('Остаться на месте до устранения отказа или сменить машину')
    click('Продолжить чтение')
    click('Дальше · С тыльной стороны')
    p.locator('.yard-entry').first.click()
    choose('Максу, его улица шире')
    before=snapshot()
    requests=[]
    p.on('request',lambda r:requests.append(r.url))
    click('В справочнике')
    dialog=p.locator('dialog.lesson-guide')
    field=dialog.get_by_role('searchbox')
    dialog.locator('[data-lesson="s01.ch16.lesson02"]').wait_for()
    field.fill('пункт 11.1')
    assert dialog.locator('[data-lesson]').count()==2
    field.fill('11.1')
    assert dialog.locator('[data-lesson]').count()==5
    assert dialog.get_by_text('Статья · 40-ФЗ · 11.1',exact=True).count()==2
    field.fill('пункт 2.4')
    assert dialog.locator('[data-lesson]').count()==0
    field.fill('2.4')
    assert 'приложение 1' in dialog.inner_text().lower()
    field.fill('8.4')
    assert dialog.locator('[data-lesson]').count()==5
    assert fits(p)
    click('Открыть урок · В среднюю полосу')
    assert dialog.get_by_role('link').get_attribute('href').startswith('https://')
    assert 'Экспертная проверка не завершена' in dialog.inner_text()
    click('К результатам')
    assert field.input_value()=='8.4'
    field.fill('перестроение')
    assert dialog.locator('[data-lesson="s01.ch04.lesson02"]').count()
    field.fill('неттакогослова')
    assert 'Ничего не найдено' in dialog.inner_text()
    p.keyboard.press('Escape')
    dialog.wait_for(state='detached')
    assert snapshot()==before
    assert [url for url in requests if '/content/' in url]==[base+'content/lesson-index.json'],requests
    assert not any('/assets/' in url or '/docs/' in url for url in requests),requests
    assert p.locator('#feedback').is_visible()
    click('Продолжить чтение')
    line=p.locator('article [data-paragraph]:focus')
    bookmark=line.inner_text()
    click('Разделы')
    click('Практика')
    click('Справочник')
    dialog.get_by_text('Найдено уроков · 91',exact=True).wait_for()
    click('Закрыть')
    click('Начать · 3 ситуации')
    choose('Костя')
    saved=snapshot()
    click('В справочнике')
    dialog.locator('[data-lesson="s01.ch06.lesson04"]').wait_for()
    click('Закрыть')
    assert snapshot()==saved
    assert p.locator('#feedback').is_visible()
    click('Дальше')
    for i in range(2):
        p.locator('.vp-label').first.click()
        click('Проверить')
        click('Дальше' if i==0 else 'Завершить тренировку')
    click('Вернуться к чтению')
    assert line.inner_text()==bookmark
    assert not errors,errors
    p.context.close()
    print('390 · 91 lessons · scene, search, training, bookmark OK')


if __name__=='__main__':
    site=server(ROOT)
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            run(browser,url(site))
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
