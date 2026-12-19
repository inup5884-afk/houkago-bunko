"""All three shelves share the home screen, with independent navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url=(sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()).split('#')[0]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(locale='ja-JP',viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.goto(url)
    p.wait_for_function('window.libraryReady')
    p.evaluate('opts.sound=false')
    def tap(a):
        p.locator('dialog[open] [data-do="'+a+'"],body:not(:has(dialog[open])) main [data-do="'+a+'"]').first.tap()
    def first(selector):
        return p.locator(selector).first.get_attribute('data-do')
    for w,h in [(320,568),(375,667),(390,844),(430,932),(568,320),(667,375),(844,390),(768,1024),(1024,768),(1280,800),(1536,864)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(140)
        if '--screens' in sys.argv:
            p.screenshot(path='../../work/tier-'+str(w)+'.png')
        assert p.locator('.home-tier').count()==3
        assert p.locator('.comics .manga-book').count()==3
        assert p.locator('.extras .manga-book').count()==0
        assert p.evaluate("""()=>{
         const rect=q=>$(q).getBoundingClientRect(),nav=rect('.snav');
         return [...document.querySelectorAll('.home-shelves button,.snav button')].every(el=>{
           const r=el.getBoundingClientRect(),top=el.closest('.snav')?innerHeight:nav.top;
           return r.width>=30&&r.height>=30&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=top+1&&
             el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
         })
        }"""),(w,h)
    p.set_viewport_size(dict(width=390,height=844))
    p.wait_for_timeout(160)
    assert p.locator('.extra-book.locked').count()==1
    tap('court:book:1')
    assert p.locator('dialog [data-do="court:start:1"]').count()==0
    tap('close')
    tap('next')
    main=first('.book')
    assert main=='choose:2'
    # Native touch events on the second row should never open a book on release.
    cdp=p.context.new_cdp_session(p)
    second_y=p.locator('.extras').evaluate('e=>e.getBoundingClientRect().y+85')
    def drag(kind,x):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=second_y)] if x else []))
    drag('touchStart',300)
    for x in [270,210,140,70]:drag('touchMove',x)
    drag('touchEnd',None)
    p.wait_for_timeout(120)
    assert first('.extra-book')=='court:book:2' and first('.book')==main
    assert not p.locator('dialog[open]').count()
    tap('court:book:2')
    tap('court:start:2')
    tap('court:return')
    assert first('.extra-book')=='court:book:2' and first('.book')==main
    assert 'つづきから' in p.locator('.extra-book').first.inner_text()
    p.locator('.extra-book').first.focus()
    p.keyboard.press('ArrowRight')
    assert first('.extra-book')=='court:book:4'
    p.keyboard.press('ArrowRight')
    assert first('.extra-book')=='court:book:6' and first('.book')==main
    assert p.locator('.comics h2').inner_text()=='漫画編'
    p.locator('.comics .manga-book.ink').tap()
    assert p.locator('.comic-intro h3').inner_text()=='写真にいない私'
    tap('close')
    p.locator('.comics .manga-book.simple').tap()
    assert p.locator('.comic-intro h3').inner_text()=='ベルと星くず駅'
    assert p.locator('.comic-intro').is_visible()
    tap('close')
    p.locator('.comics .extra-book').nth(1).focus()
    p.keyboard.press('ArrowRight')
    assert p.evaluate('document.activeElement.dataset.do')=='manga:open:tide'
    p.keyboard.press('Enter')
    assert p.locator('.comic-intro h3').inner_text()=='ベルと海底郵便局'
    tap('close')
    tap('court:nextShelf')
    assert first('.extra-book')=='court:book:0'
    tap('index')
    tap('jumpExtra')
    assert p.locator('.catalog [data-do^="court:book:"]').count()==7
    assert p.locator('.catalog [data-do^="manga:open:"]').count()==3
    tap('court:book:4')
    tap('court:start:4')
    p.keyboard.press('Escape')
    assert first('.extra-book')=='court:book:4'
    assert not errors,errors[:4]
    print('PASS home covers, 11 sizes, touch, keyboard, bookmark, locked volume, home return, catalog')
    browser.close()
