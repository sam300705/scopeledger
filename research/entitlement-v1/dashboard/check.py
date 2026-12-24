"""Run from research/entitlement-v1. No listening socket or external calls."""
import subprocess
from playwright.sync_api import sync_playwright, expect

html = subprocess.check_output(['node','dashboard/build.mjs']).decode()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(offline=True)
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('request', lambda request: requests.append(request.url))
    page.set_content(html)
    page.keyboard.press('Tab')
    expect(page.locator('#scenario')).to_be_focused()
    for width in (1280, 768, 390, 320):
        page.set_viewport_size(dict(width=width,height=900))
        for name in ('verified','delegated','absent','rechecked','conflict','barred'):
            page.select_option('#scenario',name)
            expect(page.locator('#timeline button')).to_have_count(7)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,name)
            if name in ('verified','delegated','rechecked'):
                assert page.locator('#decision strong').all_text_contents() == ['4','2']
                expect(page.locator('#proof')).to_contain_text('delegates' if name=='delegated' else 'allow R release')
            else:
                expect(page.locator('#decision strong,.columns')).to_have_count(0)
                expect(page.locator('#decision')).to_contain_text('Controlling' if name=='barred' else 'Clarification')
                if name=='absent':
                    expect(page.locator('#proof')).not_to_contain_text('m-release')
                else:
                    expect(page.locator('#proof')).to_contain_text('prohibit R release')
            page.click('[data-event="d"]')
            expect(page.locator('#proof')).to_contain_text('consume 3')
    page.click("#early")
    expect(page.locator(".plot")).to_have_count(0)
    page.click("#late")
    expect(page.locator("#delta")).to_contain_text("a and b")
    page.locator(".plot button").first.click()
    expect(page.locator("#proof")).to_contain_text("grant 8")
    assert not requests and not errors, (requests,errors)
    print('Chromium',browser.version,'passed six scenarios at four widths, offline')
    browser.close()
