"""Check linked tales, their saves, the optional twelve seconds and the five reading tendencies."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    br=pw.chromium.launch()
    p=br.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce',locale='ja-JP')
    p.set_default_timeout(7200)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    def tap(k):
        p.locator('dialog[open] [data-do="'+k+'"],body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    def shot(k):
        if '--screens' in sys.argv:
            p.wait_for_timeout(260)
            p.screenshot(path='../../work/new-'+k+'.jpg',quality=94)
    def check():
        assert p.evaluate("$('.scroll').scrollWidth<=$('.scroll').clientWidth+1")
    def helper():
        p.evaluate("""()=>{
         window.clickUI=key=>{const el=(panel.open?panel:app).querySelector('[data-do="'+key+'"]');
           if(!el||el.disabled)throw Error('missing '+key);el.click()};
         window.readAll=()=>{for(let i=0;i<100&&mode==='read';i++)clickUI('go')};
         window.nextSide=()=>{for(let i=0;i<20&&panel.querySelector('[data-do=sideNext]');i++)clickUI('sideNext')};
         window.startVolume=(i,night=false)=>{shelf();choose(i-1);if(night)investigate('start');else jump([book.start])};
         window.seed=(i)=>{const b=library[i-1];record(b).finished=b.list.filter(id=>ends[id].ok)};
         window.twoFacts=(a,b)=>{clickUI('detect');clickUI('evidence:'+a);clickUI('evidence:'+b);clickUI('confront')};
         opts.sound=false
        }""")
    helper()
    tap('results');tap('profile:shelf')
    assert '白紙' in p.locator('.typetitle').inner_text()
    tap('returnProfile');tap('close');tap('choose:0')
    assert not p.locator('[data-do="sideindex:1"]').count()
    tap('start')
    assert not p.locator('.edgeprompt,.inpicture').count()
    p.evaluate("readAll()");tap('pick:2');p.evaluate('readAll()')
    tap('profile:run')
    assert p.locator('[data-axis=c] summary').count()
    tap('close');tap('home')
    assert not p.evaluate("extras.allowed('again')")
    p.evaluate("seed(1);startVolume(1)")
    assert not p.evaluate("extras.allowed('link1')")
    p.wait_for_selector('.inpicture[data-for="class"]')
    assert p.locator('.inpicture>g').count()==1
    shot('opening');tap('side:again');p.evaluate('nextSide()')
    shot('again')
    assert p.locator('.answer').count()==4
    tap('answer:3');p.evaluate('nextSide()');tap('close')
    assert p.evaluate("state.p===0&&log.sideSeen.again[0]===3")
    p.evaluate("shelf();choose(0)");tap('sideindex:1');tap('side:quiet');p.evaluate('nextSide()')
    shot('quiet')
    assert p.locator('.answer').count()==4
    tap('answer:3');p.evaluate('nextSide()')
    assert '十二秒' in p.locator('.sidebody').inner_text()
    tap('close')
    p.evaluate("seed(2);shelf()");shot('shelf')
    assert p.locator('.tucked').count()==1
    tap('choose:0');tap('sideindex:1');shot('extras');tap('side:link1')
    shot('linked');p.evaluate('nextSide()');tap('answer:0');p.evaluate('nextSide()');tap('close')
    p.evaluate("startVolume(1)")
    p.wait_for_selector('.inpicture[data-for="class"]')
    assert p.locator('.inpicture>g').count()>=4
    assert p.evaluate("$('#traces').dataset.light==='f'")
    shot('friends')
    p.evaluate("startVolume(2,true);jump(['night2_start'],7)")
    tap('history');shot('history')
    assert p.locator('.stranger').count()==1
    tap('side:h2');p.evaluate('nextSide()');tap('answer:1');p.evaluate('nextSide()')
    assert '未完' in p.locator('.sidebody').inner_text()
    tap('close')
    p.evaluate("""()=>{
      log.finished=[book.night.list.find(x=>!ends[x].ok)];
      jump(['night2_start'],11)
    }""")
    tap('go')
    assert p.locator('.speaker small').inner_text()=='13 / 12'
    assert not p.locator('[data-do=skip]').count()
    shot('thirteen')
    tap('saveMark');tap('go')
    assert p.evaluate("mode==='question'&&!state.margin")
    p.reload();helper();tap('choose:1');tap('night');tap('investigate:mark')
    assert p.evaluate("state.margin==='page2'&&!!extras.extraPage()")
    tap('side:page2');p.evaluate('nextSide()');tap('answer:0');p.evaluate('nextSide()');tap('close')
    tap('back')
    assert p.locator('.speaker small').inner_text()=='12 / 12'
    p.evaluate("startVolume(3);readAll()");tap('pick:0');p.evaluate('readAll()')
    tap('detect');assert p.locator('.missing').count()==2
    tap('close')
    p.evaluate("startVolume(3);readAll()");tap('pick:1');p.evaluate('readAll()')
    tap('detect');tap('evidence:0');tap('evidence:3')
    shot('facts')
    tap('confront');tap('answer:0');p.evaluate('nextSide()')
    assert 'CLEAR' in p.locator('.sidebody').inner_text()
    tap('close')
    p.evaluate('twoFacts(1,2)');tap('answer:2');p.evaluate('nextSide()')
    assert '未完' in p.locator('.sidebody').inner_text()
    tap('close')
    p.evaluate("startVolume(3);readAll()")
    assert p.evaluate("extras.allowed('page3')")
    p.evaluate("""()=>{
      for(let i=1;i<=28;i++)seed(i);
      revealLastBook();seed(29);pos=0;shelf();
      for(const b of library)if(b.night)record(b.night).finished=[b.night.list.find(x=>!ends[x].ok)];
      shelf()
    }""")
    shot('shelf2')
    assert p.locator('.duet').count()==2 and p.locator('.litwindow').count()==1
    p.evaluate("startVolume(2);jump(['blue','cyan','kanon'],5);advance()")
    p.keyboard.press('d')
    assert p.locator('.sideread').count()==1
    tap('close');tap('side:sleeve');tap('close')
    p.evaluate("""()=>{
      for(let [i,w] of Object.entries(whispers)){
        startVolume(+i,true);readAll();clickUI('history');clickUI('side:'+w.key);clickUI('close')
      }
      shelf();clickUI('results')
    }""")
    tap('profile:shelf');p.locator('details.dimension').first.locator('summary').tap()
    shot('profile');check()
    p.set_viewport_size(dict(width=320,height=568));check()
    tap('returnProfile');tap('close')
    count=p.evaluate("""()=>{
      const before=JSON.stringify(libraryProgress());
      let total=0;
      for(const s of Object.values(sideStories)){
        if(!extras.allowed(s.key))throw Error('locked '+s.key);
        for(const [j,a] of s.choices.entries()){
          shelf();choose(s.v-1);clickUI('sideindex:'+s.v);clickUI('side:'+s.key);
          if(s.key==='lamp'){clickUI('evidence:'+(j===2?1:0));clickUI('evidence:'+(j===2?2:3));clickUI('confront')}
          nextSide();clickUI('answer:'+j);nextSide();
          if(!$('.sideend')||!panel.innerText.includes(a[2])||$('.scroll').scrollWidth>$('.scroll').clientWidth+1)throw Error(s.key+j);
          total++;clickUI('close')
        }
      }
      if(JSON.stringify(libraryProgress())!==before)throw Error('story record changed');
      return total
    }""")
    assert count==95
    tap('results')
    assert '95 / 95' in p.locator('.deliveries summary').inner_text()
    p.locator('.deliveries summary').tap()
    assert '29 / 29' in p.locator('.deliveries').inner_text()
    check();tap('close')
    p.reload();helper()
    assert p.evaluate("library.flatMap(b=>Object.values(record(b).sideSeen||{}).flat()).length===95")
    p.evaluate("""()=>{
      startVolume(1);readAll();clickUI('pick:0');
      if(!personality.report(true).list[0].items.length)throw Error('friend');
      startVolume(1);readAll();clickUI('pick:1');
      if(personality.report(true).list[1].items[0].name!==nodes.open.next.a[1].label)throw Error('romance');
      if(log.picks.open!=='basket')throw Error('latest choice');
      if($('#traces').dataset.light!=='l')throw Error('variation');
      shelf();choose(0);clickUI('sideindex:1');clickUI('side:quiet');nextSide()
    }""")
    p.wait_for_function("!document.querySelector('.silence')",timeout=16500)
    p.evaluate('nextSide()')
    assert '十二秒' in p.locator('.sidebody').inner_text()
    assert not errors,errors
    print('PASS 29 linked books, 10 whispers, both 13/12 pages, evidence, 95 side endings, profile, printed covers and timed silence')
    br.close()
