from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').getenv('CHROME'),args=['--no-sandbox'])
 for width in [390,1366]:
  page=b.new_page(viewport={'width':width,'height':910})
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(Path('dist/index.html').resolve().as_uri())
  page.screenshot(path='/tmp/view'+str(width)+'.png')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.fill('#q','gavle')
  assert page.locator('article').count()==2
  page.select_option('#price','4000000')
  assert page.locator('article').count()==1
  page.click('.save',timeout=2000)
  page.reload()
  page.click('#saved')
  assert page.locator('article').count()==1
  page.click('h3 button',timeout=2000)
  assert 'map_action=pano' in page.locator('dialog a').first.get_attribute('href')
  page.click('dialog button.outline')
  page.fill('#n0','3000000')
  page.fill('#n1','600000')
  assert page.input_value('#n4')=='3200'
  page.fill('#n4','3000')
  assert '15 000' in page.inner_text('#result').replace('\xa0',' ')
  assert not errors,errors
  print(width,'ok')
  page.click('.close')
  page.click('#all')
  page.locator('.pick').first.click()
  page.locator('.pick').nth(1).click()
  page.click('#compare')
  assert page.locator('td').count()==18
  page.click('.close')
  page.click('#viewMap')
  assert page.locator('#mapPanel a').count()==4
  page.fill('#q','Gävle')
  page.click('#watch')
  page.click('#keep')
  page.click('.close')
  page.click('#all')
  page.click('#watch')
  page.click('[data-run="0"]')
  assert page.locator('article').count()==2
  assert 'G%C3%A4vle' in page.locator('#external a').first.get_attribute('href')
  assert not errors,errors
  print('Extra OK')
