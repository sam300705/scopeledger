"""Run from P1. Serve only the three local assets, entirely inside Playwright."""
from pathlib import Path
from subprocess import check_output
from playwright.sync_api import sync_playwright
import csv
import sys

origin = 'http://localhost:8931/'
assets = ['index.html', 'sheet.css', 'sheet.js']
errors = []


def serve(route):
    url = route.request.url
    if url not in [origin + name for name in assets]:
        errors.append(url)
        return route.abort()
    route.fulfill(path=url.split('/')[-1])


def visit(browser, scripts):
    page = browser.new_page(java_script_enabled=scripts, service_workers='block')
    page.set_default_timeout(4000)
    page.route('**/*', serve)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto(origin + assets[0])
    return page


def print_text(page):
    pdf = page.pdf(format='A4')
    return check_output(['pdftotext', '-', '-'], input=pdf).decode()


def inspect(page, name):
    if '--visual' in sys.argv:
        page.screenshot(path=name + '.png')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = visit(browser, True)
    inspect(page, 'desktop')
    fields = page.locator('form [name]')
    header, = csv.reader(Path('../../pilot/P1/WORKSHEET.csv').read_text().splitlines())
    names = fields.evaluate_all('els => els.map(el=>el.name)')
    assert sorted(names) == sorted(header + ['project', 'contract', 'revision', 'service'])
    assert fields.evaluate_all("els=>els.every(e=>!e.value && (e.labels.length || e.ariaLabel))")
    checklist = Path('../../pilot/P1/BALANCE.md').read_text().splitlines()
    assert page.locator('summary').text_content() == checklist[0][2:]
    assert page.locator('li').all_text_contents() == [line[3:] for line in checklist[2:]]
    key = page.keyboard.press
    for target in ['print', 'reset']:
        key('Tab')
        assert page.locator('#'+target+':focus-visible').count()
    key('Tab')
    key('Tab')
    key('Enter')
    assert page.locator('details[open]').count()
    key('Tab')
    assert page.locator('[name=review_id]:focus').count()
    page.fill('[name=project]', '<b>public</b>')
    page.fill('[name=quantity]', 'NULL')
    assert fields.evaluate_all('els=>els.filter(e=>e.value).length') == 2
    for width in [320, 390, 768, 1280]:
        page.set_viewport_size(dict(width=width, height=800))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        if width == 390:
            page.locator('table').scroll_into_view_if_needed()
            inspect(page, 'mobile')
    page.focus('#add')
    key('Enter')
    assert page.locator('fieldset').count() == 2
    assert page.locator('fieldset:last-child [name=record_id]:focus').count()
    page.keyboard.type('SECOND')
    assert page.locator("fieldset").last.locator("[name=quantity]").input_value() == ""
    page.locator('textarea').first.fill('quote '*80+'ENDMARK')
    output = print_text(page)
    assert output.count('\f') >= 2 and all(x in output for x in ['SECOND','ENDMARK','NULL','<b>public</b>'])
    assert page.locator('.paper').all_text_contents() == ['']*fields.count()
    for accept in (False, True, True):
        page.once('dialog', lambda d: d.accept() if accept else d.dismiss())
        page.locator('.remove').first.click()
        if not accept:
            assert page.locator('fieldset').count() == 2
    assert page.locator('#empty').is_visible()
    page.click('#add')
    for accept in (False, True):
        page.once('dialog', lambda d: d.accept() if accept else d.dismiss())
        page.click('#reset')
        assert page.input_value('[name=project]') == ('' if accept else '<b>public</b>')
    page.fill('[name=review_id]', 'scratch')
    assert page.evaluate("async()=> !(localStorage.length || sessionStorage.length || document.cookie || (await indexedDB.databases()).length || (await caches.keys()).length)")
    page.reload()
    assert not page.input_value('[name=review_id]')
    assert page.evaluate('async()=> !(localStorage.length || sessionStorage.length || document.cookie || (await indexedDB.databases()).length || (await caches.keys()).length)')
    blank = print_text(visit(browser, False))
    assert all(x in blank for x in ['Review context','Event 1','Target remaining','Manual determination'])
    assert not errors, errors
    print(browser.version, 'worksheet checks passed, printed pages', output.count('\f'), blank.count('\f'))
    browser.close()
