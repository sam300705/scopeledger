import json,hashlib,subprocess
from playwright.sync_api import sync_playwright

html=subprocess.check_output(['node','lab/build.mjs']).decode()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(offline=True)
    page.set_default_timeout(3000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url))
    page.set_content(html)
    assert not errors,errors
    for width in [1280,768,390,320]:
        page.set_viewport_size(dict(width=width,height=900))
        for i in range(5):
            page.select_option('#choice',str(i))
            assert page.locator('.stat').count()==(0 if i==2 else 4)
            if i in [3,4]:
                assert page.locator('.stat strong').last.inner_text()==('5' if i==3 else '1')
                assert ('R2' if i==3 else 'BEACON') in page.inner_text('#breadcrumb')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,i)
        page.select_option('#choice','0')
        page.fill('input','9')
        assert '6 for review' in page.inner_text('#root')
        with page.expect_download() as download:
            page.click('.export')
        bundle=json.loads(download.value.path().read_text())
        digest=bundle.pop('digest')
        assert hashlib.sha256(json.dumps(bundle,separators=(',',':')).encode()).hexdigest()==digest
        assert set(bundle)=={'v','token','T','K','policy','hashes'}
        page.locator('.tile').first.press('Enter')
        assert 'Page ' in page.inner_text('#root')
        page.click('summary')
        page.locator('details button').last.click()
        assert 'consume' in page.inner_text('mark')
        page.click('summary')
        page.fill('input','consume')
        page.locator('.tile:visible').first.click()
        assert 'consume' in page.inner_text('mark')
        page.fill('input','noSuchMatch')
        assert not page.locator('.tile:visible').count()
        page.get_by_text('Compare',exact=True).click()
        page.locator('.tile').last.click()
        assert not page.locator('input').count() and not page.locator('.stat').count()
        page.locator('section').last.locator('.tile').filter(has_text='Deny').click()
        assert 'Deny' in page.inner_text('mark')
        page.get_by_text('Imports',exact=True).click()
        assert 'EMPTY' in page.inner_text('#root')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        print(width,'offline, keyboard, provenance, export and gates OK')
    browser.close()
