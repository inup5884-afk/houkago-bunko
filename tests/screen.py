"""Check real CSS animation playback, cleanup, settings and reduced motion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    br=pw.chromium.launch()
    p=br.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='no-preference')
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    def tap(k):
        p.locator('dialog[open] [data-do="'+k+'"],body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    def shot(key):
        if '--screens' in sys.argv:p.screenshot(path='../../work/scene-fx-'+key+'.jpg')
    tap('sound')
    tap('choose:0');tap('start')
    p.wait_for_function("document.querySelectorAll('#effects .petals i').length>0")
    p.wait_for_timeout(700)
    shot('spring')
    assert p.evaluate("!opts.sound&&document.querySelector('#effects').getAnimations({subtree:true}).length>1")
    tap('menu');tap('options');tap('visual:off');tap('close')
    assert not p.locator('#effects > div').count()
    p.reload();tap('resumeLast')
    assert not p.locator('#effects > div').count()
    tap('menu');tap('options');tap('visual:soft');tap('close')
    assert p.evaluate("document.body.dataset.visuals==='soft'")
    tap('menu');tap('options');tap('visual:full');tap('close')
    p.evaluate("""()=>{
       window.atPage=(n,i)=>{opts.instant=true;const pages=nodes[n].pages;jump([n],pages.indexOf(pages.filter(p=>!p.interlude)[i-1]))};
       for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);
       revealLastBook();shelf();choose(1);atPage('relay',9)
    }""")
    p.wait_for_timeout(650)
    shot('rain')
    assert p.locator('#effects .rain i').count()==52
    assert p.evaluate("getComputedStyle(document.querySelector('#effects')).pointerEvents==='none'")
    for n,i,kind in [('blue',9,'rings'),('autoB',5,'shadow'),('datesB',3,'message'),('fin10097',1,'shutter'),
                     ('night3_start',6,'grain'),('v12_z',2,'snow'),('v19_z',6,'beats'),('v5_z',2,'gleam'),
                     ('v27_z',1,'stage'),('v16_left',2,'light')]:
        p.evaluate('([n,i])=>atPage(n,i)',[n,i])
        assert p.locator('#effects .'+kind).count()==1,(n,i,kind)
        if kind=='shadow':
            assert p.locator('#art[data-double=yes]').count()
            p.wait_for_timeout(555)
            shot('shadow')
        if kind=='snow':
            p.wait_for_timeout(600)
            shot('snow')
    p.evaluate("atPage('relay',9)")
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_function("document.querySelector('#effects').children.length===0")
    p.evaluate("atPage('autoB',5)")
    assert not p.locator('#art[data-double=yes]').count()
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function("document.querySelector('#art').dataset.double==='yes'")
    tap('menu');tap('home')
    assert not p.locator('#effects > div, #art[data-double=yes]').count()
    assert not errors,errors
    print('PASS all 12 visual accents, independent mute, controls, reduced motion, cleanup and reload')
    br.close()
