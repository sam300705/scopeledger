"""Optional public Chromium regression, using the installed Playwright runner."""
import json
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from practice import example
from review import server


def exercise(browser, folder):
    paths = [folder/name for name in ('pin', 'history', 'candidate')]
    pin, history, packet = example()
    for path, item in zip(paths, (pin, history, packet)):
        path.write_text(json.dumps(item))
    with server(paths) as http:
        thread = threading.Thread(target=http.serve_forever, daemon=True)
        thread.start()
        try:
            base = f'http://127.0.0.1:{http.server_port}'
            page = browser.new_page()
            errors, requests = [], []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: requests.append(r.url))
            page.goto(base+'/')
            expect(page.locator('#input')).to_have_text('Local public files')
            page.keyboard.press('Tab')
            expect(page.locator('#run')).to_be_focused()
            assert page.locator('#run').evaluate("e => getComputedStyle(e).outlineStyle") == 'solid'
            page.keyboard.press('Enter')
            expect(page.locator('#state')).to_have_text('Passed')
            expect(page.locator('#size')).to_have_text('2,002')
            for width in (1280, 768, 390, 320):
                page.set_viewport_size({'width':width, 'height':850})
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if '--inspect' in sys.argv and width in (1280, 390):
                    page.screenshot(path=f'public-{width}.png', full_page=True)
            page.keyboard.press('Tab')
            page.keyboard.press('Enter')
            expect(page.locator('#keep')).to_be_focused()
            page.keyboard.press('Escape')
            expect(page.locator('#state')).to_have_text('Passed')
            page.click('#reset')
            page.keyboard.press('Tab')
            page.keyboard.press('Enter')
            expect(page.locator('#state')).to_have_text('Ready')
            expect(page.locator('#run')).to_be_focused()
            packet['view']['records'][0]['recorded'] = '<img src=x>CANARY'
            paths[-1].write_text(json.dumps(packet))
            page.click('#run')
            expect(page.locator('#note')).to_contain_text('recorded UTC milliseconds')
            assert 'CANARY' not in page.content()
            expect(page.locator('#count')).to_have_text('—')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.evaluate('!localStorage.length && !sessionStorage.length')
            assert not page.context.cookies()
            page.route('**/result', lambda route: route.abort())
            page.click('#run')
            expect(page.locator('#note')).to_contain_text('unavailable')
            assert not errors, errors
            assert set(requests) == {base+s for s in ('/', '/review.css', '/review.js', '/result')}
            page.close()
        finally:
            http.shutdown()
            thread.join()


if __name__ == '__main__':
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
        print('Chromium', browser.version)
        exercise(browser, Path(folder))
        browser.close()
        print('Operator page passed')
