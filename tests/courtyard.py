"""Open all seven books from the main shelf, using an isolated browser profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(viewport=dict(width=390,height=844),locale='ja-JP',is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(10000)
    p.goto(url.split('#')[0])
    p.wait_for_function("window.libraryReady===true")
    def tap(cmd):
        p.locator('[data-do="court:'+cmd+'"]').first.tap()
    p.evaluate("opts.sound=false;opts.instant=true;choose(0);act('start');advance();act('saveMark');close();shelf()")
    main=p.evaluate("JSON.stringify(db.books.sakura)")
    tap('shelf')
    assert p.locator('.court-book.shut').count()==4
    tap('book:6')
    assert not p.locator('[data-do="court:start:6"]').count()
    p.locator('.ptop .round').tap()
    tap('book:0')
    tap('start:0')
    tap('art')
    assert p.locator('.court-zoom .court-art').is_visible()
    p.locator('.court-zoom .slim').tap()
    tap('auto')
    p.locator('.court-line .inline-term').first.tap()
    assert 'びんせん' in p.locator('dialog').inner_text()
    p.locator('dialog .primary').tap()
    assert '自動' in p.locator('.court-auto').inner_text()
    tap('next')
    tap('history')
    p.locator('.entry .inline-term').last.tap()
    p.locator('dialog .primary').tap()
    assert p.locator('.entry').count()==2
    p.locator('.ptop .round').tap()
    tap('menu')
    p.locator('.wordlink').tap()
    assert '招待状' in p.locator('dialog').inner_text()
    p.locator('dialog [data-do="court:menu"]').tap()
    tap('size')
    line=p.locator('.court-line').inner_text()
    p.reload()
    tap('shelf')
    tap('book:0')
    tap('resume:0')
    assert p.locator('.court-line').inner_text()==line
    p.keyboard.press('ArrowLeft')
    assert '便せん' in p.locator('.court-line').inner_text()
    p.keyboard.press('ArrowRight')
    assert p.locator('.court-line').inner_text()==line
    tap('return')
    p.emulate_media(reduced_motion='reduce')
    p.evaluate("""async()=>{
      const sheets=['serena','sol','bell','meeting'];
      await Promise.all(sheets.map(async k=>{
        const im=new Image();im.src='assets/extra/'+k+'.webp';await im.decode();
        if(im.naturalWidth!==im.naturalHeight||im.naturalWidth<1024)throw Error(k)
      }));
      window.take=(key)=>{
        const a=(panel.open?panel:app).querySelector('[data-do="court:'+key+'"]');
        if(!a||a.disabled)throw Error(key+' missing '+app.innerText.slice(-130));a.click()
      };
      window.readPages=()=>{
        let safety=26;while($('.court-reader.page')&&safety-->0)take('next');
        if(safety<=0)throw Error('page loop')
      };
    }""")
    for i in range(7):
        p.evaluate("""i=>{
          const b=schoolTales.list[i],rec=record(b);
          const start=()=>{take('book:'+i);take('start:'+i);readPages()};
          const num=()=>app.querySelectorAll('.court-answers button').length;
          start();if(num()!==(i===6?4:3))throw Error('opening choices');
          take('pick:'+(num()-1));readPages();
          if(!$('.court-end').innerText.includes('BAD END'))throw Error('bad');
          take('retry');take('pick:0');readPages();
          if(num()!==2)throw Error('gating before clear');
          take('pick:1');readPages();take('return');
          if(i<6&&i%2===0&&!$('[data-do="court:book:'+(i+1)+'"]').classList.contains('shut'))throw Error('unlocked on bad');
          start();take('pick:1');readPages();take('pick:0');readPages();take('return');
          if(!rec.finished.includes('two'))throw Error('second ending');
          start();take('pick:0');readPages();if(num()!==3)throw Error('missing replay');
          take('pick:0');readPages();take('return');
          start();take('pick:'+(i===6?2:0));readPages();take('pick:2');readPages();
          if(!$('.court-end').innerText.includes('TRUE END')||new Set(rec.finished).size!==5)throw Error(b.title);
          take('return')
        }""",i)
    assert p.locator('.court-book.stamped').count()==7
    tap('results')
    assert '100％' in p.locator('dialog').inner_text()
    p.locator('dialog [data-do="court:notes"]').tap()
    assert 'まだ見つけていない' not in p.locator('dialog').inner_text()
    p.locator('.ptop .round').tap()
    assert p.evaluate('JSON.stringify(db.books.sakura)')==main
    assert p.evaluate("""()=>{
      const rows=readingTime.read().rows.filter(r=>r.volume===0&&r.kind==='side');
      const events=rows.flatMap(r=>r.events);
      return rows.reduce((s,r)=>s+r.pages,0)>200&&events.some(e=>e.type==='clear')&&events.some(e=>e.type==='incomplete')
    }""")
    print('PASS seven books, words, back, reload, replay gates, 35 endings, main save, time log')
    p.reload()
    tap('shelf')
    assert p.locator('.court-book.stamped').count()==7
    for w,h in [(320,568),(568,320),(390,844),(844,390),(1280,780)]:
        p.set_viewport_size(dict(width=w,height=h))
        issues=p.evaluate("""()=>{
          const bad=[];
          if($('.court-scroll').scrollWidth>innerWidth)bad.push('shelf');
          for(const button of app.querySelectorAll('.court-book')){
            const r=button.querySelector('.court-art').getBoundingClientRect();
            if(Math.abs(r.width-r.height)>2||r.width<75)bad.push(['cover',r.width,r.height]);
          }
          const check=label=>{
            const r=$('.court-page'),a=$('.court-frame').getBoundingClientRect();
            if(a.width<65||r.scrollWidth>r.clientWidth+1||$('.court-nav').getBoundingClientRect().bottom>innerHeight+1||
               r.scrollHeight>r.clientHeight+1||app.scrollWidth>innerWidth||app.scrollHeight>innerHeight)bad.push([label,r.scrollHeight-r.clientHeight,a.width]);
          };
          for(let i=0;i<7;i++){
            courtyard.act('start',i);
            check('page'+i);
            const nodes=schoolTales.list[i].parts;
            const copy=$('.court-line');
            for(const [id,n] of Object.entries(nodes)){
              for(const [j,page] of n.pages.entries()){
                copy.replaceChildren();wordBook.typeset(copy,page.line,[]);check(i+'-'+id+j)
              }
            }
            let s=0;
            while($('.court-reader.page')&&s++<15)courtyard.act('next');
            check('question'+i);courtyard.act('pick',0);
            while($('.court-reader.page')&&s++<28)courtyard.act('next');
            check('choices'+i);courtyard.act('pick',2);
            while($('.court-reader.page')&&s++<50)courtyard.act('next');
            check('end'+i);courtyard.act('return')
          }
          return bad.slice(0,12)
        }""")
        assert not issues,(w,h,issues)
    p.goto(url.split('#')[0]+'#extra')
    p.reload()
    assert p.locator('.court-book').count()==7
    assert not errors,errors
    print('PASS 252 pages, 16 drawings, five viewports and direct link')
    b.close()
