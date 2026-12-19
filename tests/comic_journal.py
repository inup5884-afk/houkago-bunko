"""Read, leave, revisit choices and check a pre-journal bookmark in an isolated browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

base=(sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()).split('#')[0]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(locale='ja-JP',viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    def shot(name):
        if '--screens' in sys.argv:
            p.wait_for_timeout(250)
            p.screenshot(path='../../work/journal-'+name+'.png')
    def tap(action):
        p.locator('dialog[open] [data-do="manga:'+action+'"],body:not(:has(dialog[open])) main [data-do="manga:'+action+'"]').first.tap()
    def branch(i):
        tap('line:'+str(i))
        tap('next')
    p.goto(base+'#manga-tide')
    p.wait_for_selector('.comic-intro')
    assert not p.locator('dialog [data-do="manga:journal"]').count()
    p.evaluate('opts.sound=false')
    tap('start')
    # A bookmark in the middle of a page follows its frame after rotation.
    p.locator('[data-art="listen"]').evaluate("e=>e.scrollIntoView()")
    p.wait_for_timeout(300)
    tap('exit')
    p.reload()
    p.set_viewport_size(dict(width=568,height=320))
    tap('open:tide')
    tap('resume')
    assert p.evaluate("Math.abs($('[data-art=listen]').getBoundingClientRect().top-$('.comic-scroll').getBoundingClientRect().top)<3")
    p.set_viewport_size(dict(width=390,height=844))
    # Save part of the way through a frame, without using the home button.
    p.locator('[data-art="owl"]').evaluate("e=>{e.scrollIntoView();$('.comic-scroll').scrollTop+=117}")
    p.evaluate("window.dispatchEvent(new Event('pagehide'))")
    p.reload()
    tap('open:tide')
    tap('resume')
    assert p.evaluate("Math.abs($('[data-art=owl]').getBoundingClientRect().top-$('.comic-scroll').getBoundingClientRect().top+117)<3")
    tap('line:1')
    tap('exit')
    tap('open:tide')
    tap('resume')
    assert '足' in p.locator('.change strong').inner_text() or '先に' in p.locator('.change strong').inner_text()
    assert p.evaluate("$('.comic-scroll').scrollTop>1000")
    tap('next')
    tap('compare')
    assert p.locator('.comic-dots.compare span').count()==3
    shot('compare')
    branch(1)
    branch(2)
    branch(1)
    tap('next')
    assert '未完' in p.locator('.comic-end').inner_text()
    assert p.locator('.comic-new').count()==1
    tap('journal')
    assert p.locator('.route-stop').count()==4
    assert '一番線' not in p.locator('dialog').inner_text()
    assert '金魚鉢' not in p.locator('dialog').inner_text()
    assert '星を釣る' not in p.locator('dialog').inner_text()
    tap('untried')
    shot('branch')
    tap('jump:blush')
    assert p.evaluate('record(tideComic).comic.path.join("/")')=='start/fair/yo/blush'
    assert '姉さん' in p.locator('.change strong').inner_text()
    assert p.locator('.comic-dots .picked').count()==1
    tap('next')
    tap('next')
    assert 'CLEAR' in p.locator('.comic-end').inner_text()
    assert '12%' in p.locator('.comic-meter').inner_text()
    shot('clear')
    tap('journal')
    assert p.locator('[data-do="manga:jump:blush"]').count()==1
    tap('untried')
    assert p.locator('[data-do="manga:jump:blush"]').count()==0
    tap('closeJournal')
    tap('exit')
    tap('open:tide')
    p.locator('.comic-record>summary').tap()
    p.locator('.comic-record li summary').last.tap()
    assert '拍手' in p.locator('.comic-record details[open] p').inner_text()
    tap('journal')
    tap('jump:fair')
    assert p.locator('.comic-dots button').count()==4
    assert p.evaluate('record(tideComic).comic.path.join("/")')=='start/fair'
    tap('exit')
    assert '完 1/8' in p.locator('.manga-book.tide .ed').inner_text()
    shot('shelf')
    tap('open:tide')
    shot('intro')
    # Simulate the previous version, before per-scene paths and offsets were saved.
    p.evaluate("""()=>{
      const r=record(tideComic);
      delete r.trails;delete r.comic.place;persist()
    }""")
    p.reload()
    tap('open:tide')
    tap('journal')
    shot('restored')
    for width,height in [(320,568),(375,667),(568,320),(390,844),(1280,800)]:
        p.set_viewport_size(dict(width=width,height=height))
        assert p.evaluate("$('.comic-journal .scroll').scrollWidth<=$('.comic-journal .scroll').clientWidth+1")
    tap('jump:yo')
    assert p.evaluate('record(tideComic).comic.path.join("/")')=='start/fair/yo'
    assert p.evaluate('record(tideComic).finished.length===2')
    assert p.evaluate('record(starComic).finished.length===0')
    tap('journal')
    p.evaluate("manga.action('jump','light')")
    assert p.locator('.comic-journal[open]').count()==1
    tap('closeJournal')
    p.evaluate("opts.size=1.16;document.documentElement.style.setProperty('--size',1.16)")
    tap('compare')
    for width,height in [(320,568),(375,667),(390,844),(844,390),(1280,800)]:
        p.set_viewport_size(dict(width=width,height=height))
        assert p.evaluate("""()=>{
          const bar=$('.comic-bar'),box=$('.comic-scroll');
          return bar.scrollWidth<=bar.clientWidth+1&&box.scrollWidth<=box.clientWidth+1&&
            bar.querySelector('h1').scrollWidth<=bar.querySelector('h1').clientWidth+1&&
            [...document.querySelectorAll('.compare button')].every(x=>x.scrollWidth<=x.clientWidth+1)
        }"""),width
    # A page with only a Next button must not reveal the following scene early.
    tap('exit')
    tap('open:ink')
    tap('start')
    tap('next')
    tap('journal')
    assert p.locator('.route-stop').count()==1
    assert not p.locator('[data-do="manga:jump:print"]').count()
    tap('closeJournal')
    tap('next')
    tap('journal')
    assert p.locator('[data-do="manga:jump:print"]').count()==1
    tap('jump:print')
    assert p.evaluate('record(ribbonComic).comic.path.join("/")')=='start/photo/print'
    assert not errors,errors[:5]
    print('PASS frame and choice resume, journal, old save, filtered choices, replay, endings and 5 viewports')
    browser.close()
