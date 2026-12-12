"""Read both sides of every new perspective. Check that the main question never changes."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    def shot(name):
        if '--screens' in sys.argv:
            p.wait_for_timeout(180)
            p.screenshot(path='../../work/pov-'+name+'.jpg')
    def touch(k):
        p.locator('dialog[open] [data-do="'+k+'"], body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    p.goto(url)
    p.evaluate("""()=>{
      window.tap=k=>{
       const el=(panel.open?panel:app).querySelector('[data-do="'+k+'"]');
       if(!el)throw Error('missing '+k+' / '+document.body.innerText.slice(-120));el.click()
      };
      window.readUntilChoice=()=>{while(mode==='read')advance()};
      tap('choose:0');tap('start');readUntilChoice()
    }""")
    assert not p.locator('.viewlink').count()
    p.evaluate("()=>{tap('pick:2');readUntilChoice();tap('retry')}")
    assert not p.locator('.viewlink').count()
    p.evaluate("""()=>{
      for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);
      revealLastBook();record(lastBook).finished=[2903];shelf();
      tap('index');tap('choose:2');tap('start');readUntilChoice()
    }""")
    shot('question')
    touch('view:0:0')
    shot('witness1')
    touch('view:0:1')
    shot('witness2')
    touch('view:1:0')
    touch('view:1:1')
    assert '香澄' in p.locator('.viewart').inner_text()
    touch('close')
    p.evaluate("""()=>{
      window.follow=id=>{
        let pos=available(currentNode()).findIndex(a=>a.to===id);
        if(pos===-1)throw Error('missing route '+id);
        tap('pick:'+pos);readUntilChoice()
      };
      follow('seri');follow('deskS');follow('both')
    }""")
    touch('view:0:0')
    assert 'しずく' in p.locator('.viewart').inner_text()
    touch('view:0:1')
    touch('close')
    assert p.evaluate("currentNode().id==='both'&&mode==='question'")
    p.set_viewport_size({'width':320,'height':568})
    p.evaluate("""()=>{
      opts.size=1.16;shelf();tap('index');tap('choose:0');tap('start');readUntilChoice()
    }""")
    shot('small')
    touch('view:0:0')
    touch('view:0:1')
    shot('smalltext')
    touch('close')
    count=p.evaluate("""()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const snapshot=()=>JSON.stringify([state,log.finished,log.routes,log.visited,log.mark,log.read,available(currentNode())]);
      let total=0;
      for(const [i,b] of library.entries()){
        shelf();tap('index');tap('choose:'+i);tap('start');readUntilChoice();
        for(const id of (i===2?[b.start,'both']:[b.start])){
          if(id==='both'){follow('kasumi');follow('deskK');follow('both')}
          const choices=document.querySelectorAll('.questions button').length;
          check(choices>=2&&choices<=4,'choice count '+id);
          check(!!document.querySelector('.viewlink'),'missing viewpoint '+id);
          tap('saveMark');
          const old=snapshot();
          for(const [j,v] of viewpoints[id].entries()){
            app.querySelector('.viewlink').click();
            if(viewpoints[id].length>1)tap('view:'+j+':0');
            check(panel.innerText.includes(v.action),'action '+id);
            tap('view:'+j+':1');
            check(panel.innerText.includes(v.last.split('~').at(-1)),'missing text '+id);
            check(log.views.includes(viewKey(j)),'read mark '+id);
            const area=panel.querySelector('.scroll');
            check(area.scrollWidth<=area.clientWidth+1,'overflow '+id);
            tap('close');
            check(snapshot()===old&&mode==='question','changed story '+id);
            total++
          }
        }
      }
      return total
    }""")
    assert count==33,count
    p.reload()
    touch('resumeLast')
    assert '既読' in p.locator('.viewlink').inner_text()
    assert p.evaluate("book===lastBook&&mode==='question'&&tally(lastBook).count===1")
    assert not errors,errors
    print('PASS',count,'viewpoints, both testimonies, unlocks, bookmarks, old choices and reload')
    browser.close()
