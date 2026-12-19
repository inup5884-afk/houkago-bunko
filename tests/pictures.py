"""Illustrations, Japanese vocabulary, concurrent choices and route-specific text."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport=dict(width=390,height=844),reduced_motion='reduce',
                        locale='ja-JP',is_mobile=True,has_touch=True)
    errors = []

    def open_tab():
        p = ctx.new_page()
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.wait_for_function("window.libraryReady === true")
        p.evaluate("""()=>{
          opts.sound=false;opts.instant=true;
          window.toQ=()=>{for(let i=0;i<130&&mode==='read';i++)advance()};
          window.begin=i=>{shelf();choose(i-1);act('start');toQ()};
          window.selectLabel=id=>{
            const i=available(currentNode()).findIndex(x=>x.to===id);
            if(i<0)throw Error('missing '+id);act('pick:'+i);toQ()
          }
        }""")
        return p

    p = open_tab()
    assert p.evaluate("""async()=>{
        const keys=Object.keys(pictureNames);
        for(let i=0;i<keys.length;i+=6)await Promise.all(keys.slice(i,i+6).map(async k=>{
          const img=new Image();img.src=asset(k);await img.decode();
          if(img.naturalHeight<710||img.naturalWidth<400)throw Error(k)
        }));
        return keys.length
    }""")==70
    p.evaluate("choose(0);act('prints:0:shelf')")
    assert p.locator('.plate').count()==0 and p.locator('.plateunknown').count()==19
    assert '折れた芯' not in p.locator('#panel').inner_text()
    p.evaluate("close();act('start');while(state.p<7)advance()")
    assert p.evaluate("wordBook.learned().map(w=>w.word).sort()") == sorted(['途端','動揺','芯'])
    saved = p.evaluate("JSON.stringify(log.save)")
    p.locator('.wordcue').tap()
    assert 'どうよう' in p.locator('#panel').inner_text()
    p.locator('[data-do="words:page"]').tap()
    assert p.locator('.wordrow').count()==3
    p.locator('.wordrow').last.tap()
    assert p.locator('.lesson').count()==1
    p.locator('[data-do="words:page:back"]').tap()
    p.locator('.trywords').tap()
    for i in range(3):
        assert p.locator('[data-do^="wordAnswer:"]').count()==3
        p.evaluate("""wrong=>{
          const w=wordList.find(w=>w.meaning===$('.cluedef').innerText);
          const opts=[...panel.querySelectorAll('[data-do^="wordAnswer:"]')];
          opts.find(b=>(b.innerText===w.word)!==wrong).click();
          if(!$('.lesson')?.innerText.includes(w.kana))throw Error(w.word)
        }""",i==1)
        p.locator('[data-do="nextword"]').tap()
    assert '3問中、2問正解' in p.locator('#panel').inner_text()
    p.evaluate("close()")
    assert p.evaluate("JSON.stringify(log.save)")==saved
    p.evaluate("while(state.p<17)advance()")
    assert p.evaluate("log.pictures.length===7&&here().pic==='folio2'")
    p.locator('.lookart').tap()
    assert p.locator('.artfull img').get_attribute('alt')=='机の脚の下'
    p.locator('.artfull').tap()
    assert not p.locator('.platefoot').is_visible()
    p.keyboard.press('ArrowLeft')
    assert p.locator('.artfull img').get_attribute('alt')=='折れた芯'
    assert not p.locator('.platefoot').is_visible()
    cdp=ctx.new_cdp_session(p)
    for kind,x in [('touchStart',300),('touchMove',200),('touchMove',100),('touchEnd',0)]:
        # Space out the movement like a real finger instead of a zero-time fling.
        p.wait_for_timeout(65)
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[dict(x=x,y=420)] if x else []})
    assert p.locator('.artfull img').get_attribute('alt')=='机の脚の下'
    # Let Chromium finish the swipe gesture before starting a separate tap.
    assert not p.locator('.platefoot').is_visible()
    p.wait_for_timeout(180)
    p.locator('.artfull').tap()
    p.locator('.plateopen').tap()
    assert p.locator('.plate').count()==7
    assert p.locator('.plateunknown').count()==12
    p.locator('.plate').first.tap()
    p.locator('.ptop .round').tap()
    assert p.locator('.plate').count()==7
    p.locator('[data-do="close"].slim').tap()
    assert p.evaluate("state.p===17&&mode==='read'")
    for width,height in ((320,568),(568,320),(390,844),(844,390),(1366,768)):
        p.set_viewport_size(dict(width=width,height=height))
        p.evaluate("jump(['open'],7)")
        assert p.evaluate("""([w,h])=>{
          const q=s=>$(s).getBoundingClientRect();
          return innerWidth===w&&innerHeight===h&&q('.wordcue').right<=q('#turn').left&&
                 q('.wordcue').bottom<=q('.readnav').top+1&&q('.wordcue').top>=q('.story-row:last-child').bottom-5
        }""",[width,height]),width
    p.reload()
    p.evaluate("act('results')")
    assert '7 / 180' in p.locator('.allprints:not(.wordlink)').inner_text()
    assert '228 語' in p.locator('.allprints.wordlink').inner_text()
    p.locator('.allprints:not(.wordlink)').click()
    assert p.locator('.printvolume').count()==1
    p.close()
    print('PASS 70 new illustrations, reading log, album, swipe, quiz, 5 viewports')
    p=open_tab()
    p.evaluate("""()=>{for(let i=0;i<3;i++)record(library[i]).finished=[library[i].list.find(id=>ends[id].ok)];persist()}""")
    q=open_tab()
    for tab in (p,q):
        tab.evaluate("begin(4);selectLabel('v4_pink')")
    q.evaluate("selectLabel('v4_3')")
    p.wait_for_function('log.finished.includes(403)')
    assert 'くしゃみ' in p.locator('[data-do="pick:2"]').inner_text()
    p.locator('[data-do="pick:2"]').click()
    assert p.evaluate("state.path.at(-1)")== 'v4_right'
    r=open_tab()
    assert r.evaluate("""()=>{
      for(let i=0;i<8;i++)record(library[i]).finished=[library[i].list.find(id=>ends[id].ok)];
      begin(9);selectLabel('v9_study');selectLabel('v9_5');
      function count(){
        const t=state.path.flatMap((_,i)=>routeScene(state.path,i).pages).map(x=>x.line);
        return [state.end,t.length,t.length-new Set(t).size,t.filter(x=>x.includes('巣立ち観覧席')).length]
      }
      const one=count();begin(9);selectLabel('v9_study');selectLabel('v9_rest');selectLabel('v9_5');
      return [one,count()]
    }""")==[[905,45,0,1],[905,56,0,1]]
    assert r.evaluate("""()=>{
      shelf();choose(1);investigate('start');log.finished=[book.night.list[0]];jump(['night2_start'],11);
      advance();const line=here().line;advance();act('history');return panel.textContent.includes(line)
    }""")
    assert not errors,errors
    print('PASS active choice across tabs, 2 rejoined paths, page 13 history')
    b.close()
