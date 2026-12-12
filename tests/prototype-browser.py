"""Run Prototype 3.0 in Chromium against a locally served checkout."""
import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:8000/prototype-3.html")
parser.add_argument("--chromium", help="Path to a system Chromium executable")
args = parser.parse_args()

content = json.loads((Path(__file__).parents[1] / "content/chapter-01.json").read_text())
issues = []


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def check(condition, description):
    if not condition:
        issues.append(description)


def fits(page, screen):
    check(
        page.evaluate("document.documentElement.scrollWidth <= innerWidth"),
        f"{page.viewport_size['width']}px: horizontal overflow on {screen}",
    )


def wait_for_reader_restore(page):
    page.evaluate("""new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)))""")


def run(page, scheme):
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("https://telegram.org/**", lambda route: route.abort())
    page.clock.install()
    page.goto(args.url)
    expect(button(page, "Продолжить чтение")).to_be_visible()
    check(page.locator("html").evaluate("(el) => !el.dataset.theme"), "System theme overridden")
    fits(page, "today")
    page.keyboard.press("Tab")
    expect(page.get_by_role("link", name="К содержанию")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()

    button(page, "История").click()
    expect(button(page, "Читать").nth(1)).to_be_disabled()
    button(page, "Читать").first.click()
    expect(page.get_by_role("heading", name=content["episodes"][0]["title"])).to_be_visible()
    expect(page.locator("nav")).to_be_hidden()
    wait_for_reader_restore(page)
    check(page.evaluate("scrollY === 0"), "New episode opens below its heading and controls")

    button(page, "Аа").click()
    button(page, "‹ Чтение").click()
    expect(page.locator("article")).to_be_visible()
    button(page, "Аа").click()
    page.get_by_label("Тема").select_option("dark")
    page.get_by_label("Размер текста").select_option("xlarge")
    button(page, "Вернуться к чтению").click()
    wait_for_reader_restore(page)
    paragraph = page.locator('[data-paragraph="12"]')
    expect(paragraph).to_have_css("font-size", "26px")
    fits(page, "large-text reader")
    paragraph.evaluate("(element) => element.scrollIntoView({block: 'start'})")
    page.wait_for_function(
        "JSON.parse(localStorage.vp_app_30).positions['s01.ch01.ep01'].paragraph === 12"
    )
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    button(page, "Продолжить чтение").click()
    page.wait_for_function(
        """() => {
            const top = document.querySelector('[data-paragraph="12"]')?.getBoundingClientRect().top;
            return top >= 0 && top < 24;
        }"""
    )
    button(page, "Отметить прочитанным").click()
    expect(button(page, "Читать").nth(1)).to_be_enabled()
    check(page.locator("main").evaluate("(el) => el === document.activeElement"),
          "Finishing an episode loses keyboard focus")

    button(page, "Календарь").click()
    fits(page, "calendar")
    button(page, "Следующий сюжетный день").click()
    expect(page.locator('[aria-current="date"]')).to_have_attribute("data-day", "2")
    button(page, "Живая история").click()
    expect(button(page, "Следующий сюжетный день")).to_be_disabled()
    button(page, "Роман").click()
    expect(button(page, "Следующий сюжетный день")).to_be_enabled()

    button(page, "Практика").click()
    button(page, "Открыть урок").first.click()
    button(page, "К заданиям").click()
    fits(page, "question")
    expect(button(page, "Проверить")).to_be_disabled()
    page.get_by_role("radio").first.check()
    button(page, "Проверить").click()
    expect(page.locator("#feedback")).to_be_focused()
    expect(page.locator("#feedback")).to_contain_text("Правильный ответ:")
    button(page, "Следующий вопрос").click()
    check(page.locator("main").evaluate("(el) => el === document.activeElement"),
          "Advancing to the next question loses keyboard focus")

    button(page, "Практика").click()
    button(page, "Дорожные лаборатории").click()
    assert button(page, "Открыть").count() == 6
    button(page, "Открыть").first.click()
    expect(page.locator(".vp-diagram svg")).to_be_visible()
    fits(page, "lab")
    page.get_by_role("radio", name="Водитель").check()
    button(page, "Проверить").click()
    expect(page.locator("#feedback")).to_contain_text("Верно.")
    button(page, "Прогресс").click()
    expect(page.get_by_text("Попытки: 1 · лаборатории: 1 / 16")).to_be_visible()
    expect(page.get_by_text(re.compile(r"Ошибок: 1"))).to_be_visible()
    fits(page, "progress")
    button(page, "К повторению").click()
    expect(page.get_by_text("Сейчас нет доступных повторений.")).to_be_visible()
    page.clock.fast_forward(86_401_000)
    button(page, "Практика").click()
    page.get_by_role("button", name=re.compile(r"^Повторение · [1-9]")).click()
    expect(page.get_by_role("radio").first).to_be_visible()
    check(not errors, f"Uncaught browser errors: {errors}")
    print(f"Completed {page.viewport_size['width']}px ({scheme})")


def check_illustrations(page):
    page.route("https://telegram.org/**", lambda route: route.abort())
    page.goto(args.url)
    button(page, "История").click()
    illustrated = [asset for asset in content["assets"] if asset["status"] == "ready"]
    for index, episode in enumerate(content["episodes"]):
        assets = [asset for asset in illustrated if asset["episodeId"] == episode["id"]]
        if not assets:
            break
        button(page, "Читать").nth(index).click()
        if index == 1:
            expect(button(page, "Закрепить · выезд со двора")).to_have_count(0)
            button(page, "Сесть за руль").click()
            button(page, "Подъеду ближе, чтобы он остановился").click()
            button(page, "Отмотать назад").click()
            button(page, "Подожду перед тротуаром").click()
            button(page, "Вернуться в машину").click()
        expect(page.locator("article figure")).to_have_count(len(assets))
        for asset in assets:
            img = page.get_by_role("img", name=asset["alt"], exact=True)
            img.scroll_into_view_if_needed()
            img.evaluate("(img) => img.decode()")
            assert img.evaluate("""img => {
                const rect = img.getBoundingClientRect();
                const expectedHeight = rect.width * img.naturalHeight / img.naturalWidth;
                return rect.width > 0 && Math.abs(rect.height - expectedHeight) < 1
                    && getComputedStyle(img).objectFit === 'contain';
            }"""), asset["id"]
            assert img.locator("..").evaluate("(figure) => figure.previousElementSibling.textContent") == asset["afterParagraph"]
            fits(page, f"illustration {asset['id']}")
        if index == 1:
            button(page, "Закрепить · выезд со двора").click()
            button(page, "Нет").click()
            button(page, "Завершить эпизод").click()
        else:
            button(page, "Отметить прочитанным").click()
    print(f"Completed placement and loading checks for {len(illustrated)} images")


def check_telegram_hooks(page):
    page.route("https://telegram.org/**", lambda route: route.fulfill(
        content_type="application/javascript",
        body="""
            window.telegramCalls = {events: {}};
            const calls = window.telegramCalls;
            window.Telegram = {WebApp: {
                ready() { calls.ready = true; },
                expand() { calls.expand = true; },
                contentSafeAreaInset: {top: 18, bottom: 12},
                onEvent(name, handler) { calls.events[name] = handler; },
                BackButton: {
                    onClick(handler) { calls.back = handler; },
                    show() { calls.visible = true; },
                    hide() { calls.visible = false; }
                }
            }};
        """,
    ))
    page.goto(args.url)
    expect(button(page, "Продолжить чтение")).to_be_visible()
    assert page.evaluate("telegramCalls.ready && telegramCalls.expand")
    assert page.evaluate("!telegramCalls.visible")
    button(page, "Продолжить чтение").click()
    assert page.evaluate("telegramCalls.visible")
    button(page, "Аа").click()
    page.evaluate("telegramCalls.back()")
    expect(page.locator("article")).to_be_visible()
    page.evaluate("telegramCalls.back()")
    expect(button(page, "Читать").first).to_be_visible()
    assert page.evaluate("!telegramCalls.visible")
    assert page.evaluate("""getComputedStyle(document.documentElement)
        .getPropertyValue('--tg-content-safe-area-inset-bottom').trim() === '12px'""")
    page.evaluate("""
        Telegram.WebApp.contentSafeAreaInset.bottom = 24;
        telegramCalls.events.contentSafeAreaChanged();
    """)
    assert page.evaluate("""getComputedStyle(document.documentElement)
        .getPropertyValue('--tg-content-safe-area-inset-bottom').trim() === '24px'""")
    print("Completed Telegram SDK contract check with a simulated WebApp")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=args.chromium)
    for width, scheme in [(320, "light"), (390, "dark"), (430, "light")]:
        context = browser.new_context(viewport={"width": width, "height": 720}, color_scheme=scheme,
                                      is_mobile=True, has_touch=True, device_scale_factor=2)
        run(context.new_page(), scheme)
        context.close()
    check_illustrations(browser.new_page(viewport={"width": 320, "height": 720}))
    check_telegram_hooks(browser.new_page())

if issues:
    raise SystemExit("\n".join(dict.fromkeys(issues)))
print("Browser QA passed.")
