"""Run separately from the reader suite, in fresh Chromium contexts."""
import json, os
from playwright.sync_api import sync_playwright
from chapter_final import FINAL
from browser import ROOT, server


def check(browser, url, width, option, expected):
    context = browser.new_context(viewport={"width": width, "height": 820})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def click(text):
        page.get_by_role("button", name=text, exact=True).click()

    def title(text):
        page.get_by_role("heading", name=text, exact=True).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    def read(key):
        return page.evaluate("key => localStorage.getItem(key)", key)

    first_key = "vp_chapter_pilot_1:s01.ch01"
    second_key = "vp_chapter_pilot_1:s01.ch02"
    page.goto(url)
    title("До субботы")
    assert read("vp_app_30") is None
    page.evaluate("localStorage.setItem('vp_app_30','untouched')")
    click("Дальше")
    anchor = page.locator("main p").first.inner_text()
    first = read(first_key)
    assert json.loads(first)["positions"]["s01.ch01.ep01"]["paragraph"] == 1
    click("Глава 2")
    title("Вечерняя группа")
    assert not page.locator("main img").count()
    def advance(stop):
        page.evaluate("""stop => {
            for(let i=0;i<150;i++){
                if([...document.querySelectorAll('main h3')].some(h=>h.textContent===stop))return;
                const next=[...document.querySelectorAll('main button')].find(b=>b.textContent==='Дальше');
                if(!next)break;
                next.click();
            }
            throw Error('Missing stop: '+stop);
        }""",stop)

    advance("Можно ли принять предложение Антона?")
    click(option)
    assert page.locator("output").inner_text().startswith(expected)
    before_exam = json.loads(read(second_key))
    assert len(before_exam["learning"]["events"]) == 1
    assert before_exam["course"]["answers"]["s01.ch02.start0"]["first"] == (width == 390)
    page.reload()
    title("Вечерняя группа")
    assert page.locator("output").inner_text().startswith(expected)
    assert json.loads(read(second_key)) == before_exam
    advance("Итоговая проверка")
    for start in [False, True]:
        for index, (answer,_) in enumerate(FINAL):
            click('Тихая улица, мастер, полностью оборудованная машина' if not start and index==0 else answer)
        page.get_by_text('Результат · '+('8' if start else '7')+' из 8',exact=True).wait_for()
        if not start:
            click("Пройти заново")
    second = read(second_key)
    course = json.loads(second)["course"]
    assert course["firstExam"] == [3]+[1]*7 and course["exam"] == [1]*8 and not course["passed"]
    page.reload()
    page.get_by_text("Результат · 8 из 8", exact=True).wait_for()
    click("Глава 1")
    title("До субботы")
    page.reload()
    title("До субботы")
    assert page.locator("main p").first.inner_text() == anchor
    click("Глава 2")
    title("Вечерняя группа")
    page.get_by_text("Результат · 8 из 8", exact=True).wait_for()
    assert read(first_key) == first and read(second_key) == second
    assert read("vp_app_30") == "untouched"
    assert not errors, errors
    context.close()
    print("PASS", width, expected, "scene, exam retry, first answer, reload, bookmark, isolated saves")


if __name__ == "__main__":
    site = server(ROOT)
    try:
        url = f"http://127.0.0.1:{site.server_address[1]}/tests/chapter-pilot.html"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
            check(browser, url, 390, "Отложить первое трогание до занятия на площадке", "Верно.")
            check(browser, url, 320, "Дождаться, когда улица опустеет", "Ошибка.")
            browser.close()
    finally:
        site.shutdown()
        site.server_close()
