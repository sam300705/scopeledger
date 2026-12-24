from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path="/usr/bin/chromium", headless=True)
    for width in (320, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 860}, offline=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_content(Path("report.html").read_text())
        assert page.locator("li").count() == 3
        assert page.locator("meter").count() == 15
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement.id") == "view"
        for count in [181, 3, 8, 3, 195]:
            page.keyboard.press("ArrowDown")
            assert page.locator("li").count() == count
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        print(width, "keyboard, filters, layout OK")
        page.close()
    browser.close()
