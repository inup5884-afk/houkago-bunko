"""Standalone browser records. Verify the collection card and the first optional letter."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    br=pw.chromium.launch()
    p=br.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,reduced_motion='reduce',locale='ja-JP')
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def tap(k):
        p.locator('dialog[open] [data-do="'+k+'"],body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    def shot(name):
        if '--screens' in sys.argv:
            p.wait_for_timeout(170)
            p.screenshot(path='../../work/card-'+name+'.jpg',quality=94)
    def fits():
        return p.evaluate("()=>{const s=$('.scroll');return s.scrollWidth<=s.clientWidth+1}")
    def stat():
        return p.evaluate("""()=>{let s=libraryProgress();return [s.cleared,s.books,s.good,s.target,s.night,s.nightTotal,
        s.bad,s.badTotal,s.collected,s.total,s.views,s.viewTotal,s.bonus.count]}""")
    p.goto(url)
    assert stat()==[0,28,0,261,0,64,0,113,0,441,0,33,0]
    shot('shelf')
    tap('results')
    assert p.locator('.ring').inner_text()=='0%'
    shot('empty')
    p.locator('.nextread').tap()
    assert not p.locator('.postlink').count()
    tap('start')
    p.evaluate("()=>{while(mode==='read')advance()}")
    tap('pick:2')
    p.evaluate("()=>{while(mode==='read')advance()}")
    assert p.locator('.sign').inner_text()=='未完'
    assert stat()==[0,28,0,261,0,64,1,113,1,441,0,33,0]
    shot('ending')
    before=p.evaluate('JSON.stringify(state)')
    tap('mail:0:end')
    shot('paper')
    tap('mail:1:end')
    shot('letter')
    tap('mail:2:end')
    shot('choices')
    assert p.locator('.replychoice').count()==3
    replies=set()
    for k in [3,4,5]:
        tap('mail:'+str(k)+':end')
        replies.add(p.locator('.reply').inner_text())
        if k==3:shot('reply')
        if k!=5:tap('mail:2:end')
    tap('close')
    assert len(replies)==3
    assert p.evaluate("JSON.stringify(state)") == before
    assert p.evaluate("!opened(1) && log.postscript.length===3 && log.finished.length===1")
    p.reload();tap('choose:0')
    assert '3 / 3' in p.locator('dialog .postlink').inner_text()
    tap('mail:0:book');tap('mail:1:book');tap('mail:2:book')
    tap('mail:5:book');tap('choose:0');tap('close')
    # A save created before there was mail. Duplicate and unknown IDs don't count.
    p.evaluate("""()=>{const r=record(library[0]);delete r.postscript;
       r.finished=[1,1,4,4,123456];r.views=['open#0','open#0','wrong'];
       for(let i=1;i<7;i++)record(library[i]).finished=library[i].list.filter(x=>ends[x].ok).slice(0,1);
       record(library[1].night).finished=library[1].night.list;persist()}""")
    p.reload();tap('choose:0')
    assert '一通' in p.locator('dialog .postlink').inner_text()
    tap('close');tap('results')
    assert p.locator('.ring').inner_text()=='25%'
    assert stat()[0:4]==[7,28,7,261] and stat()[10]==1
    assert p.locator('.spines .readbook').count()==7
    shot('week')
    p.locator('.collection summary').tap()
    shot('all')
    for w,h in [(320,568),(375,667),(568,320),(844,390),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert fits()
        if w in [320,1366]:shot(str(w))
    p.set_viewport_size(dict(width=390,height=844))
    tap('volume:0');tap('endinfo:1:0:1');tap('mail:0:results')
    assert fits()
    tap('close');tap('results')
    p.locator('.nextread').tap()
    assert p.evaluate("book===library[7]")
    tap('close')
    p.evaluate("""()=>{for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok).slice(0,1);persist()}""")
    p.reload();tap('results')
    assert p.locator('.ring').inner_text()=='100%' and p.locator('.resultrow').count()==28
    assert '233種類' in p.locator('.nextread').inner_text()
    p.locator('.nextread').tap()
    assert p.locator('.albumhead').count()==1
    tap('close')
    p.evaluate("""()=>{for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);persist()}""")
    p.reload();tap('results')
    assert p.locator('.ring').inner_text()=='100%' and p.locator('.resultrow').count()==29
    shot('gold')
    p.locator('.nextread').tap()
    assert p.evaluate('book===lastBook')
    tap('close')
    p.evaluate("record(lastBook).finished=lastBook.list;persist()")
    tap('results');p.locator('.nextread').tap()
    assert p.locator('.casehead').count()==1
    tap('close')
    p.evaluate("""()=>{for(const b of library){
        record(b).finished=[...b.list];if(b.night)record(b.night).finished=[...b.night.list]
    } persist()}""")
    p.reload();tap('results')
    assert stat()==[28,28,261,261,64,64,113,113,441,441,1,33,3]
    assert p.locator('.congrats').count()==1
    assert '441 / 441' in p.locator('.collection summary').inner_text()
    assert not errors,errors
    print('PASS main 0/7/28, optional volume, all 441 endings, views, next goal, first letter, 3 replies and old saves')
    br.close()
