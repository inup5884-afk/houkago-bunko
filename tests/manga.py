"""Exercise the actual comic buttons, every path, every picture and both shelf entrances."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

base=(sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()).split('#')[0]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(locale='ja-JP',viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.set_default_timeout(10500)
    def tap(action):
        p.locator('dialog[open] [data-do="manga:'+action+'"],body:not(:has(dialog[open])) main [data-do="manga:'+action+'"]').first.tap()
    def shot(label):
        if '--screens' in sys.argv:
            p.wait_for_timeout(160)
            p.screenshot(path='../../work/edition-'+label+'.png')
    p.goto(base+'#manga')
    p.wait_for_selector('.comic-intro')
    p.evaluate('opts.sound=false')
    tap('start')
    assert p.locator('.comic-dots button').count()==2
    shot('start')
    tap('cycle')
    assert '号外' in p.locator('.change strong').inner_text()
    shot('switch')
    tap('next')
    assert p.locator('.comic-cell').first.get_attribute('data-art')=='stall'
    assert p.locator('.comic-dots button').count()==3
    shot('story')
    tap('line:2')
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    tap('resume')
    p.locator('.comic-go').scroll_into_view_if_needed()
    assert 'スクープ' in p.locator('.change strong').inner_text()
    shot('scoop')
    tap('next')
    tap('next')
    p.locator('.comic-cell .inline-term').first.tap()
    assert '読み方と意味' in p.locator('dialog').inner_text()
    p.locator('dialog .round').first.tap()
    tap('next')
    tap('next')
    assert 'BAD END' in p.locator('.comic-end').inner_text()
    tap('retry')
    assert '選択済み' in p.locator('.change').inner_text() and p.locator('.comic-dots .picked').count()==1
    tap('cycle')
    assert '選択済み' not in p.locator('.change').inner_text()
    tap('next')
    tap('next')
    assert 'CLEAR' in p.locator('.comic-end').inner_text()
    tap('restart')
    tap('next')
    assert p.locator('.comic-cell').first.get_attribute('data-art')=='timer'
    tap('zoom:0')
    zoom=p.locator('.comic-zoom img')
    zoom.wait_for(state='visible')
    assert zoom.evaluate('async img=>{await img.decode();return img.naturalWidth>0}')
    p.keyboard.press('Escape')
    tap('next')
    assert p.locator('.comic-dots button').count()==4
    p.evaluate("$('.comic-scroll').scrollTop=1e4")
    shot('ghost')
    tap('back')
    tap('back')
    tap('cycle')
    tap('next')
    assert p.locator('.comic-dots button').count()==4
    p.evaluate("$('.comic-scroll').scrollTop=1e4")
    shot('news')
    # Enumerate the script independently. No dead choices, unused art or circular links.
    paths=p.evaluate("""()=>{
      const {art,scenes,endings}=ribbonComic,all=[],pictures=new Set(),vis=new Set();
      function explore(id,ids){
        if(ids.includes(id))throw Error('cycle '+id);
        const s=scenes[id];ids=ids.concat(id);vis.add(id);
        for(const [k] of s.frames){if(!art[k])throw Error(k);pictures.add(k)}
        if([s.lines,s.end,s.next].filter(Boolean).length!==1)throw Error(id);
        if(s.lines){
          const n=s.lines.filter(l=>!l[2]).length;
          if(n<2||s.lines.length>4)throw Error('choice size '+id);
          for(const [,next] of s.lines)explore(next,ids)
        }else if(s.next)explore(s.next,ids);
        else all.push([ids,s.end])
      }
      explore('start',[]);
      if(pictures.size!==44||vis.size!==Object.keys(scenes).length||new Set(all.map(r=>r[1])).size!==10)throw Error('coverage');
      return all
    }""")
    assert p.evaluate("""async()=>{const pictures=Object.keys(ribbonComic.art);await Promise.all(pictures.map(async k=>{
      const img=new Image();img.src='assets/manga/ribbon/'+k+'.webp';await img.decode();
      if(img.width<690||img.height<430)throw Error(k)
    }));return true}""")
    for w,h in [(320,568),(844,390),(1280,800)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""paths=>{
          const tap=a=>{const el=app.querySelector('[data-do="manga:'+a+'"]');if(!el)throw Error(a);el.click()};
          const {scenes,endings}=ribbonComic;
          const check=()=>{const box=$('.comic-scroll');if(box.scrollWidth>box.clientWidth+1)throw Error('overflow');};
          for(const [ids,id] of paths){
            manga.action('restart');
            for(const [j,name] of ids.entries()){
              const s=scenes[name];
              if($('.strip-heading h2')?.textContent!==s.title)throw Error('wrong scene '+name);
              if(s.lines){
                const i=s.lines.findIndex(l=>l[1]===ids[j+1]);
                tap('line:'+i);
                if($('.change strong').innerText!==s.lines[i][0])throw Error('line '+name)
              }
              check();tap('next')
            }
            check();
            if($('.comic-end h2')?.innerText!==endings[id][1])throw Error(id);
            tap('retry');
            if(!$('.change'))throw Error('retry '+id)
          }
        }""",paths)
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    assert '完 7/7' in p.locator('.comic-record').inner_text() and '未完 3/3' in p.locator('.comic-record').inner_text()
    assert p.evaluate("record(ribbonComic).finished.length===10&&library.every(b=>!record(b).finished.length)")
    p.goto(base+'#extra')
    p.locator('.court-comic').tap()
    tap('start')
    tap('exit')
    assert p.locator('.court-grid').is_visible()
    assert not errors,errors[:5]
    print('PASS',len(paths),'paths, 44 images, 10 endings, 3 sizes, resume, rewind, glossary, both entrances')
    b.close()
