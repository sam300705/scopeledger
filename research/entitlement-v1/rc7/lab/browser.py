from pathlib import Path
from subprocess import check_output
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
html = check_output(['node', str(root / 'build.mjs')]).decode()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in [320, 390, 768, 1280]:
        page = browser.new_page(offline=True, viewport={'width':width,'height':820})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_content(html)
        page.keyboard.press('Tab')
        assert page.locator('select:focus').count()
        page.keyboard.press('Tab')
        assert page.locator('button:focus').count()
        for i, count in enumerate([1,0,2,0,3,0,1,0]):
            assert page.locator('#position').inner_text()==f'{i+1} of 8'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.locator('blockquote').count()==count, page.locator('article').inner_text()
            assert page.locator('#ranked').inner_text().split()[0]!='0'
            if count:
                assert page.locator('#stage').inner_text()=='complete'
                assert page.locator('#details small').count()==count
                assert 'BYTES [' in page.locator('#details').inner_text()
            else:
                assert page.locator('#stage').inner_text() in ['ambiguous','insufficient']
                assert page.locator('#details p').first.inner_text().strip()
                assert 'No quantity' in page.locator('#details').inner_text()
            page.keyboard.press('Enter')
        assert page.locator('#position').inner_text()=='1 of 8'
        assert not errors,errors
        page.close()
        print(width,'offline stage display, keyboard, citations and holds passed')
    browser.close()
