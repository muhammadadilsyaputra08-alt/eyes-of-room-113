import sys, json
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]; state=open('/tmp/claude-0/state_ch8.json').read()
def sh(p,n): p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx=b.new_context(viewport={'width':960,'height':540}); 
    ctx.add_init_script("localStorage.setItem('eor113.save.v1', %s); localStorage.setItem('eor113.ck.8', %s); localStorage.setItem('eor113.meta.v1', JSON.stringify({maxCh:8,endings:[],vol:{music:.7,sfx:.9},textSpeed:20,hints:false,noScare:false,tutorial:true}));" % (json.dumps(state), json.dumps(state)))
    p=ctx.new_page(); errs=[]
    p.on('console', lambda m: errs.append(m.text) if m.type=='error' else None); p.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    p.goto('http://localhost:8123/index.html'); p.wait_for_selector('.titlescr')
    p.click('text=Lanjutkan'); p.wait_for_timeout(1500); sh(p,'f_scene')
    for nav in ['map','inventory','notebook','board','files','settings']:
        p.click(f'.navbtn[data-nav={nav}]'); p.wait_for_timeout(500); sh(p,'f_'+nav)
    p.click('.navbtn[data-nav=settings]'); p.wait_for_timeout(300)
    # puzzle widgets
    def run(def_):
        return p.evaluate("d => window.__eor.UI.puzzle(d,'t')", def_)
    def drive(def_, fn, shot=None):
        p.evaluate("d => { window.__pz = window.__eor.UI.puzzle(d,'t').then(v=>window.__pzr=v); window.__pzr=null }", def_)
        p.wait_for_selector('.modal[data-modal=puzzle]'); p.wait_for_timeout(300)
        if shot: sh(p,shot)
        fn(); p.wait_for_function('window.__pzr!==null', timeout=6000)
        r=p.evaluate('window.__pzr'); print(def_['type'], r); return r
    def wheel():
        for i,n in enumerate([4,1,7]):
            for _ in range(n): p.locator('.wheel').nth(i).locator('button').first.click()
        p.click('text=Coba buka')
    drive({'type':'numlock','style':'wheel','digits':3,'code':'417','title':'w'}, wheel, 'pz_wheel')
    def keypad():
        for k in '2147': p.locator('.key', has_text=k).first.click()
        p.locator('.key', has_text='OK').click()
    drive({'type':'numlock','style':'keypad','digits':4,'code':'2147','title':'k'}, keypad, 'pz_keypad')
    def eyes():
        for i,n in enumerate([1,3,2,4]):
            for _ in range(n): p.locator('.eye').nth(i).click()
        p.click('text=Kunci urutan')
    drive({'type':'eyecombo','title':'e'}, eyes, 'pz_eyes')
    def clock():
        for _ in range(9): p.click('text=Jam +')
        for _ in range(9): p.click('text=Menit +5')
        for _ in range(2): p.click('text=Menit +1')
        p.click('button:text-is("Setel")')
    drive({'type':'clock','title':'c','h':9,'m':47}, clock, 'pz_clock')
    def audio():
        p.evaluate("()=>{const s=document.querySelector('.pz input[type=range]'); s.value=50; s.dispatchEvent(new Event('input',{bubbles:true}));}")
        p.click('text=Tandai suara ini')
    drive({'type':'audio','title':'a'}, audio, 'pz_audio')
    def gears():
        for g,i in [(0,0),(0,1),(0,2)]:
            p.locator('.gbtn').first.click(); p.locator('.gslot').nth(i).click()
    drive({'type':'gears','title':'g'}, gears, 'pz_gears')
    def marks():
        box=p.locator('.zoomcv').bounding_box()
        for x,y in [(9,7),(24,15),(36,6)]:
            p.mouse.click(box['x']+x/44*box['width'], box['y']+y/28*box['height'])
    drive({'type':'hiddenmarks','title':'h'}, marks, 'pz_marks')
    def slider():
        p.evaluate("()=>{const s=document.querySelector('.pz input[type=range]'); s.value=0; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true}));}")
    drive({'type':'slider','title':'s'}, slider, 'pz_slider')
    def redact():
        for _ in range(3): p.locator('.bar:not(.on)').first.click()
    drive({'type':'redactdoc','title':'r'}, redact, 'pz_redact')
    # finale
    sh(p,'f_scene2')
    p.click('text=Susun Kronologi'); p.wait_for_selector('.tltrack'); sh(p,'pz_timeline_a')
    order=json.loads(p.evaluate("JSON.stringify(window.__eor.Logic.TIMELINE.map(t=>t.text))"))
    for i,t in enumerate(order):
        p.locator('.tlcard', has_text=t).click(); p.locator('.tlslot').nth(i).click()
    sh(p,'pz_timeline_b'); p.click('text=Periksa kronologi'); p.wait_for_selector('.modal[data-modal=puzzle]', state='detached', timeout=5000)
    p.wait_for_selector('text=Hadapi Arthur'); p.click('text=Hadapi Arthur'); p.wait_for_selector('.dlg')
    accepts=json.loads(p.evaluate("JSON.stringify(window.__eor.Logic.FINAL.map(f=>f.accept.map(a=>window.__eor.G.evLabel(a))))"))
    for r in range(3):
        p.wait_for_selector('.evgrid'); p.wait_for_timeout(300)
        if r==0: sh(p,'f_final')
        # coba satu bukti salah dulu
        p.locator('.evcard', has_text=accepts[r][0]).first.click() if any(p.locator('.evcard', has_text=a).count() for a in accepts[r][:1]) else None
        for a in accepts[r][1:]:
            pass
        p.wait_for_timeout(300)
        if p.locator('.evgrid').count(): # masih menunggu (salah/tidak ada): pilih alternatif
            for a in accepts[r]:
                if p.locator('.evcard', has_text=a).count(): p.locator('.evcard', has_text=a).first.click(); break
        p.wait_for_selector('.dchoices .choice'); p.click('.dchoices .choice')
    p.wait_for_selector('.qbox'); sh(p,'f_conclude')
    p.locator('.qbox').nth(0).locator('.opt').nth(0).click(); p.locator('.qbox').nth(1).locator('.opt').nth(2).click(); p.click('text=Serahkan kesimpulan')
    p.wait_for_selector('.endscr'); p.wait_for_timeout(500); sh(p,'f_ending')
    print('ENDING', p.evaluate("window.__eor.S().flags.ending"))
    print('ERRORS', json.dumps(errs[:8])); b.close()
