"""Offline acceptance on generated synthetic scenarios."""
import subprocess
from playwright.sync_api import sync_playwright

html = subprocess.check_output(['node', 'dashboard/build.mjs']).decode()
with sync_playwright() as manager:
    browser = manager.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(offline=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url))
    page.set_content(html)
    assert not errors, errors
    for width in [1280,768,390,320]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.locator('#choice option').count() == 24
        for key in page.locator('#choice option').evaluate_all('opts=>opts.map(o=>o.value)'):
            page.select_option('#choice',key)
            assert not errors, errors
            assert page.evaluate("""()=>{
              const r=catalog[choice.value].decision;
              return document.documentElement.scrollWidth<=innerWidth &&
                document.querySelectorAll('button.event').length===catalog[choice.value].events.length &&
                !!document.querySelector('.metric')===!!r.amounts &&
                !!document.querySelector('.plot button')===!!r.amounts &&
                !workspace.innerText.includes('undefined')
            }"""), (width,key,page.locator('#workspace').inner_text()[:200])
        page.select_option('#choice',index=0)
        assert page.locator('.metric b').all_text_contents()==['4','4','2']
        page.locator('.plot button').last.click()
        assert page.locator('button.event').last.get_attribute('aria-pressed')=='true'
        page.locator('button.event').first.press('Enter')
        quote = page.locator('.quote').first
        quote.click()
        assert page.locator('mark').inner_text() == quote.evaluate('n=>n.firstChild.textContent')
        page.click('[data-page=History]')
        assert page.locator('.grid button').count()==2
        page.locator('.grid button').last.click()
        page.click('[data-page=Sources]')
        page.fill('input','unlikelymissing')
        assert page.locator('.list button').count()==0
        page.fill('input','')
        page.locator('.list button').first.click()
        assert page.locator('mark').count()==1
        page.click('[data-page=Scenarios]')
        assert page.locator('.list button').count()==24
        page.locator('.list button').first.click()
        assert not errors, errors
    browser.close()
    print('Offline dashboard passed at four widths across 24 cases')
