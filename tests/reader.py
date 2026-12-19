"""Exercise page additions, resume shortcuts and small-screen navigation with an isolated profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    def shot(title):
        if '--screens' in sys.argv:
            p.wait_for_timeout(250)
            p.screenshot(path='../../work/reader-'+title+'.jpg')
    def tap(action):
        p.locator('dialog[open] [data-do="'+action+'"], body:not(:has(dialog[open])) main [data-do="'+action+'"]').first.tap()
    p.goto(url)
    assert not p.locator('[data-do=resumeLast]').count()
    tap('next')
    assert p.locator('.mainline .shelfposition .active').evaluate('e=>e.previousElementSibling!==null')
    tap('prev')
    tap('index')
    shot('index')
    tap('choose:0')
    tap('start')
    # A previous release used page 9 for the first question. Skip must stop at the new text.
    p.evaluate("""()=>{
      log.read=Array.from({length:10},(_,i)=>'open:'+i);
      jump(['open'])
    }""")
    tap('skip')
    assert p.evaluate("state.p===9&&here().added&&mode==='read'")
    tap('saveMark')
    assert p.locator('.markhere').get_attribute('aria-pressed')=='true'
    tap('go')
    tap('menu')
    tap('home')
    p.reload()
    for w,h in [(390,844),(320,568),(375,667),(568,320),(667,375),(844,390),(768,1024),(1024,768),(1280,800)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(80)
        assert p.evaluate("""()=>{
          const rect=q=>document.querySelector(q).getBoundingClientRect();
          const intro=rect('.resume'),cover=rect('.display .book'),nav=rect('.snav');
          return intro.bottom<=cover.top&&cover.bottom<=nav.top&&nav.bottom<=innerHeight
            &&rect('.snav button:last-child').right<=innerWidth
            &&rect('.snav button').left>=0
        }"""),(w,h)
        if w in [390,320,1280]:shot('resume'+str(w))
    p.set_viewport_size({'width':390,'height':844})
    tap('resumeLast')
    assert p.evaluate("currentNode().id==='open'&&state.p===10")
    tap('menu')
    tap('goMark')
    assert p.evaluate("state.p===9")
    p.evaluate("()=>{while(mode==='read')advance()}")
    p.keyboard.press('b')
    assert p.evaluate("currentNode().id==='basket'")
    tap('menu')
    tap('home')
    p.evaluate("""()=>{
       record(library[0]).finished=[4];
       const b=library[1];record(b).finished=b.list.filter(x=>ends[x].ok);
       choose(1)
    }""")
    tap('night')
    tap('investigate:start')
    tap('go')
    p.reload()
    assert '夜の章' in p.locator('.resume').inner_text()
    tap('resumeLast')
    assert p.evaluate("atNight()&&state.p===1&&currentNode().id==='night2_start'")
    assert not errors,errors
    print('PASS shelf in 9 sizes, old page numbers, skip, bookmarks, touch, keyboard, main and night resume')
    browser.close()
