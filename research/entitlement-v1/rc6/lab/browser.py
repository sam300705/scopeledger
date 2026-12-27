from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with TemporaryDirectory() as d, sync_playwright() as pw:
    page_file = Path(d) / 'review.html'
    page_file.write_bytes(check_output(['node', str(root / 'build.mjs')]))
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in [320, 390, 768, 1280]:
        page = browser.new_page(offline=True, viewport={'width': width, 'height': 820})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_content(page_file.read_text())
        page.keyboard.press('Tab')
        assert page.locator('select:focus').count()
        page.keyboard.press('Tab')
        assert page.locator('button:focus').count()
        for i in range(6):
            assert page.locator('#position').inner_text() == f'{i+1} of 6'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if i not in (0,4):
                assert page.locator('#state').text_content() == 'Review required'
                assert not page.locator('blockquote').count()
                assert 'No quantity' in page.locator('article').inner_text()
                assert page.locator('#details p').first.inner_text().strip()
                assert 'Orbit has' not in page.locator('article').inner_text()
                if i==2:
                    assert 'conversion rate' in page.locator('article').inner_text()
                if i==3:
                    assert 'usage total' in page.locator('article').inner_text()
            elif i==4:
                assert page.locator('blockquote').count()==3
                assert 'under doc-1@r1' in page.locator('article').inner_text()
            else:
                assert page.locator('blockquote').inner_text() == 'Noor may transfer tiles to Ada.'
            page.keyboard.press('Enter')
        assert page.locator('#position').inner_text() == '1 of 6'
        assert not errors, errors
        page.close()
        print(width, 'keyboard, six scenarios, suppression and layout passed')
    browser.close()
