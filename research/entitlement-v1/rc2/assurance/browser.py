from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (320, 768, 1440):
        page = browser.new_page(offline=True, viewport=dict(width=width, height=900))
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: errors.append(r.url))
        page.set_content(Path("report.html").read_text())
        visible = page.locator("li:visible")
        assert visible.count() == 11
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement.id") == "query"
        page.keyboard.type("MISSING-NOTICE")
        assert visible.count() == 1
        page.keyboard.press("Control+a")
        page.keyboard.press("Backspace")
        page.keyboard.press("Tab")
        for expected in (391, 351, 40, 4, 7):
            page.keyboard.press("ArrowDown")
            assert visible.count() == expected
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.keyboard.press("Tab")
        page.keyboard.press("Enter")
        assert page.locator("details[open]").count() == 1
        assert not errors, errors
        print(width, "search, keyboard, filters, layout, offline OK")
        page.close()
    browser.close()
