from playwright.sync_api import sync_playwright
from subprocess import check_output
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page(offline=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url))
    page.set_content(check_output(['node','report.mjs']).decode())
    assert not errors,errors
    for width in [320,390,768,1280]:
        page.set_viewport_size(dict(width=width,height=950))
        for name,n in [('rc3',330),('challenge',192)]:
            page.select_option('#set',name)
            assert page.locator('#pick option').count()==n
            assert page.evaluate("""() => data[set.value].samples.every((r,i)=>{
              pick.selectedIndex=i;show();
              return detail.querySelector('h2').textContent===r.query &&
                detail.querySelectorAll('article').length===r.before.length+r.after.length &&
                document.documentElement.scrollWidth<=innerWidth
            })"""),(width,name)
        assert not errors,errors
        print(width,'all 522 comparisons offline OK')
    browser.close()
