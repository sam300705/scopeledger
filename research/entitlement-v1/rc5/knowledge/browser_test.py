"""Exercise the packaged synthetic explorer with no external connections."""
import os
from pathlib import Path
import tempfile

from playwright.sync_api import sync_playwright
from explorer import render
from examples import demo, request, record


def verify():
    page_file = Path("explorer.html").resolve()
    assert page_file.read_text() == render(demo())
    with tempfile.TemporaryDirectory(dir=Path.cwd()) as tmp:
        short = f"/proc/{os.getpid()}/cwd/{Path(tmp).name}"
        os.environ.update(TMPDIR=short, XDG_CACHE_HOME=tmp, XDG_CONFIG_HOME=tmp)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path="/usr/bin/chromium", headless=True,
                                         args=["--disable-background-networking"])
            print("Chromium", browser.version)
            for width in (320, 768, 1280):
                page = browser.new_page(viewport={"width":width, "height":780}, offline=True)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("request", lambda req: errors.append(req.url) if not req.url.startswith("file:") else None)
                page.set_default_timeout(4000)
                page.set_content(page_file.read_text())
                assert page.locator("article").count() > 10
                page.select_option("#nodes", "organization")
                assert page.locator("article").count() == 2
                page.fill("#search", "North Studio")
                assert page.locator("article").count() == 1
                page.get_by_role("button", name="Links", exact=True).click()
                page.select_option("#rels", "modifies")
                assert page.locator("article").count() == 1
                for name, text in [("History","A2"),("Conflicts","5 rounds"),("Questions","opposedQuantity")]:
                    button = page.get_by_role("button", name=name, exact=True)
                    button.focus()
                    page.keyboard.press("Enter")
                    assert text in page.inner_text("main")
                page.get_by_role("button", name="Path", exact=True).click()
                page.select_option("#start", index=0)
                page.select_option("#end", index=1)
                page.click("#trace")
                assert page.locator("article").count() > 0
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.close()
                page = browser.new_page(offline=True)
                page.set_content(render(request(record("</script><b id=unsafe>test</b>"))))
                assert not page.locator("#unsafe").count()
                assert not errors, errors
                page.close()
                print("offline viewport", width, "passed")
            browser.close()


if __name__ == "__main__":
    verify()
