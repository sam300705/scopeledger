import json,subprocess
from playwright.sync_api import sync_playwright
html=subprocess.check_output(['node','lab/build.mjs']).decode()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=b.new_page(offline=True)
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url))
    page.set_content(html)
    assert not errors,errors
    def layout():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        assert not errors,errors
    for width in [1280,768,390,320]:
        page.set_viewport_size(dict(width=width,height=920))
        page.locator('nav button').first.click()
        assert page.locator('tr').count()==5
        layout()
        page.locator('nav button').nth(1).press('Enter')
        assert page.locator('select').last.locator('option').count()==716
        layout()
        for model in ['0','1','2','3']:
            page.locator('select').nth(1).select_option(model)
            page.locator('details summary').click()
            first=page.locator('details button').first
            first.press('Enter')
            assert page.inner_text('mark')==first.inner_text()
            layout()
        if width==1280:
            assert page.evaluate("""()=>report.rows.every(r=>[...r.gold,...r.hits.flat()].every(j=>{
                const p=r.passages[j];
                const bytes=new TextEncoder().encode(r.sources[p.id]);
                return new TextDecoder('utf8',{fatal:true}).decode(bytes.slice(p.startByte,p.endByte))===p.text;
            }))""")
        page.locator('select').first.select_option('1')
        assert page.locator('select').last.locator('option').count()<716
        page.locator('nav button').last.click()
        assert 'conflict' not in page.locator('section').first.inner_text()
        assert 'conflict' in page.locator('section').last.inner_text()
        page.locator('summary').last.click()
        layout()
        with page.expect_download() as download:
            page.locator('details button').last.click()
        payload=json.loads(download.value.path().read_text())
        assert set(payload)=={'T','K','v','sources','digest'} and 'Ana' not in str(payload)
        print(width,'navigation, citations, conflicts, redaction and offline OK')
    b.close()
