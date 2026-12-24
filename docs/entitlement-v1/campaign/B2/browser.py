"""Local Chromium rehearsal checks. No saved profile or PDF."""
import csv
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
URL = 'http://127.0.0.1/index.html'
FILES = {URL.replace('index.html', f): HERE/f for f in ('index.html','review.css','review.js')}
PILOT = HERE.parents[1]/'pilot/B2'


def check_print(page):
    page.emulate_media(media='print')
    assert page.locator('input:visible, textarea:visible, button:visible').count() == 0
    pdf = page.pdf(format='A4')
    text = subprocess.check_output(['pdftotext', '-', '-'], input=pdf).decode()
    assert 'CANARY' not in text and 'Evidence review' in text
    for label in page.locator('label').all_text_contents():
        assert label in text, label
    print('Blank print pages', text.count('\f'))
    page.emulate_media(media='screen')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    print('Chromium', browser.version)
    for enabled in (True, False):
        context = browser.new_context(java_script_enabled=enabled, offline=True)
        page = context.new_page()
        page.route('**/*', lambda route: route.fulfill(path=FILES[route.request.url]) if route.request.url in FILES else route.abort())
        requests, errors = [], []
        page.on('request', lambda r: requests.append(r.url))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(URL)
        if enabled:
            fields = page.locator('input,textarea')
            names = fields.evaluate_all('els => els.map(e=>e.name)')
            assert len(names) == len(set(names)) == 28
            assert set(next(csv.reader((PILOT/'EVIDENCE.csv').read_text().splitlines()))) <= set(names)
            assert fields.evaluate_all('els=>els.every(e=>!e.value && e.labels.length===1 && e.labels[0].innerText)')
            wording = page.locator('aside').inner_text()
            for line in (PILOT/'AUTHORITY.md').read_text().splitlines():
                assert line.removeprefix('# ').removeprefix('- [ ] ') in wording, line
            for width in (1440, 1024, 768, 390, 320):
                page.set_viewport_size({'width': width, 'height': 850})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert fields.evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=44)')
                first = page.locator("#request_id").bounding_box()["y"]
                second = page.locator("#event_id").bounding_box()["y"]
                assert (second == first) if width > 600 else (second > first)
                if width == 320:
                    page.locator(".skip").click()
                    assert page.evaluate("document.activeElement.id") == "request_id"
                    page.get_by_text('Reset sheet').click()
                    page.keyboard.press('Escape')
                    assert not page.locator('dialog').is_visible()
            page.set_viewport_size({'width': 1200, 'height': 800})
            page.reload()
            page.keyboard.press('Tab')
            page.keyboard.press('Enter')
            for name in names + ['check']:
                assert page.evaluate('document.activeElement.id') == name, name
                assert page.evaluate('getComputedStyle(document.activeElement).outlineStyle') == 'solid'
                page.keyboard.press('Tab')
            page.fill('#actor', 'CANARY <img src=x onerror=alert(1)>')
            assert page.locator('img').count() == 0
            page.fill('#T_utc', '2026-02-30T00:00:00Z')
            page.fill('#utf8_start_byte_inclusive', '2')
            page.fill('#utf8_end_byte_exclusive', '1')
            page.click('#check')
            assert page.locator('.error').count() == 2
            assert page.evaluate('document.activeElement.id') == 'T_utc'
            page.fill('#T_utc', '2026-02-28T23:59:59.999Z')
            page.fill('#utf8_end_byte_exclusive', '4')
            page.click('#check')
            assert 'No format errors' in page.inner_text('#result')
            assert page.input_value('#decision') == ''
            check_print(page)
            page.click('#clear')
            assert page.evaluate('document.activeElement.id') == 'keep'
            page.keyboard.press('Enter')
            assert 'CANARY' in page.input_value('#actor')
            page.click('#clear')
            page.keyboard.press('Tab')
            page.keyboard.press('Enter')
            assert fields.evaluate_all('els=>els.every(e=>!e.value)')
            page.fill('#actor', 'CANARY')
            page.reload()
            assert not page.input_value('#actor')
            assert page.evaluate('!localStorage.length && !sessionStorage.length')
            assert not context.cookies()
        else:
            check_print(page)
        assert set(requests) <= FILES.keys(), requests
        assert not errors, errors
        context.close()
    browser.close()
    print('Browser checks passed')
