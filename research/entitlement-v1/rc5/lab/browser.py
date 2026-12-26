import subprocess,json
from playwright.sync_api import sync_playwright
html=subprocess.check_output(['node','lab/build.mjs']).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 page=b.new_page(offline=True)
 page.set_default_timeout(2500)
 errors=[]
 page.on('request',lambda r:errors.append(r.url))
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 for width in [1280,768,390,320]:
  page.set_viewport_size(dict(width=width,height=920))
  for i,count in enumerate([3,8,10,None]):
   page.select_option('#snapshot',str(i))
   if count:
    assert page.locator('strong').last.inner_text()==str(count)
   else:
    assert page.locator('strong,input').count()==0 and 'CONFLICT' in page.inner_text('#root')
   for j in range(5):
    page.locator('nav button').nth(j).press('Enter')
    assert not errors,errors
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,i,j)
    if j==1:
     for k in range(4):
      page.locator('#root select').select_option(str(k))
      assert not errors,errors
    if j==3:
     page.locator('#root select').select_option('1')
     page.locator('section').last.locator('button').first.click()
     assert page.locator('mark').count()==1
  page.select_option('#snapshot','0')
  page.fill('input','9')
  assert '6 requiring' in page.inner_text('#root')
  with page.expect_download() as dl:page.click('.export')
  payload=json.loads(dl.value.path().read_text())
  assert 'Studio' not in str(payload) and len(payload['hashes'])==4
  print(width,'offline scenarios, links, keyboard and export OK')
 b.close()
