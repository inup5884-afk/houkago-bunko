"""Check volume records, spoiler-free hints and old saves in an isolated browser."""
import pathlib
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width,height in [(320,568),(390,844),(1280,800)]:
        p=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.goto(url)
        def tap(action):
            p.locator('dialog[open] [data-do="'+action+'"], body:not(:has(dialog[open])) main [data-do="'+action+'"]').first.click()
        def result(i):
            return p.locator('.resultrow').nth(i)
        tap('results')
        assert p.locator('.resultrow').count()==28
        assert result(0).locator('.percent').inner_text()=='0%'
        assert result(1).is_disabled()
        assert p.evaluate('document.querySelector(".scroll").scrollWidth<=document.querySelector(".scroll").clientWidth')
        tap('close')
        # This position predates the carbon paper scene. No localStorage schema change.
        p.evaluate("""()=>{
          let b=library[0],r=record(b);
          r.finished=[1,2,4,4,19];r.routes.box=['open','pencil','box'];
          r.save={path:r.routes.box,p:nodes.box.pages.length};
          record(library[1]).finished=[7];persist()
        }""")
        p.reload()
        tap('results')
        assert result(0).locator('.percent').inner_text()=='13%'
        assert '完　2 / 15' in result(0).text_content()
        assert '未完　2 / 7' in result(0).text_content()
        assert result(1).locator('.percent').inner_text()=='0%'
        assert result(2).is_disabled()
        tap('volume:0')
        assert '13%（1.3割）' in p.inner_text('dialog')
        assert 'じゃがいも開花予報' not in p.inner_text('dialog')
        tap('endinfo:10013:0:1')
        assert 'ヒント' in p.inner_text('dialog')
        tap('volume:0:1');tap('resultsBack');tap('close')
        tap('choose:0');tap('continue')
        assert p.evaluate("currentNode().id==='box'&&mode==='question'")
        tap('back');tap('menu');tap('home')
        # A result view for a different book must never replace the active book.
        p.evaluate("""()=>{
          for(const b of library)record(b).finished=b.list.filter(n=>ends[n].ok);
          persist()
        }""")
        p.reload();tap('results')
        assert p.locator('.collected').count()==28
        assert all(x=='100%' for x in p.locator('.percent').all_text_contents()[:28])
        assert result(27).locator('.rnums small').text_content().startswith('未完　0 /')
        tap('volume:27');tap('resultsBack')
        assert p.evaluate('document.querySelector(".scroll").scrollTop>0')
        tap('close');tap('index');tap('choose:0');tap('start')
        tap('menu');tap('album');tap('results');tap('volume:1');tap('close')
        assert p.evaluate("book===library[0]&&currentNode().id==='open'")
        # Choices remembered on two visits to the same place should remain distinct.
        p.evaluate("""()=>{
          const click=k=>{
            const root=panel.open?panel:app;
            let el=root.querySelector('[data-do="'+k+'"]');
            if(!el)throw Error('missing '+k);el.click();
          };
          const go=()=>{for(let i=0;i<40&&mode==='read';i++)click('go')};
          go();click('pick:0');go();
          if(currentNode().id!=='carbon'||available(currentNode())[1].to!=='potato')throw Error('pencil');
          click('branch');click('to:open');click('pick:1');go();
          if(available(currentNode())[1].to!=='pairNote')throw Error('basket');
          click('branch');click('to:carbon');
          if(available(currentNode())[1].to!=='potato')throw Error('lost route');
          click('pick:1');go();click('pick:0');go();
          if(state.end!==10012||tally(book).pct!==100)throw Error('ending');
          click('results');
          if(!panel.querySelector('.collected'))throw Error('results');
          click('close');click('home')
        }""")
        assert not errors,errors
        print('PASS',width,'results, saved progress, unique CLEAR and TRUE END, locked books, hints, 100%')
        p.close()
    browser.close()
