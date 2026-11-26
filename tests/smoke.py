import sys, json
from playwright.sync_api import sync_playwright
out = sys.argv[1]
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width':960,'height':540})
    errs=[]; p.on('console', lambda m: errs.append(m.text) if m.type=='error' else None); p.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    p.goto('http://localhost:8123/index.html'); p.wait_for_selector('.titlescr', timeout=15000)
    p.screenshot(path=out+'/title.png')
    p.click('text=Game Baru'); p.wait_for_selector('.chcard'); p.screenshot(path=out+'/chapter.png')
    p.click('.chcard'); p.wait_for_selector('.narr'); p.screenshot(path=out+'/prolog.png')
    print(json.dumps(errs)); b.close()
