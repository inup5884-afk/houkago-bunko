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
    assert p.locator('.edition-pick').count()==2
    assert p.locator('.comic-record img').count()==0
    shot('choose')
    tap('style:simple')
    tap('start')
    assert p.locator('.comic-dots button').count()==2
    assert p.locator('.comic-picture img').get_attribute('src').startswith('assets/manga/simple/')
    shot('simple-start')
    tap('swap')
    assert p.locator('.comic-picture img').get_attribute('src').startswith('assets/manga/ribbon/')
    shot('start')
    tap('cycle')
    assert '号外' in p.locator('.change strong').inner_text()
    shot('switch')
    tap('next')
    assert p.locator('.comic-cell').first.get_attribute('data-art')=='stall'
    assert p.locator('.comic-dots button').count()==3
    shot('story')
    tap('line:2')
    before=p.evaluate("[$('.comic-scroll').scrollTop,$('.change').innerText,JSON.stringify(record(ribbonComic))]")
    tap('swap')
    assert p.evaluate("[$('.comic-scroll').scrollTop,$('.change').innerText,JSON.stringify(record(ribbonComic))]")==before
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    assert p.locator('.edition-pick[aria-pressed=true]').inner_text()=='シンプル絵版'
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
    assert p.locator('.comic-last img').get_attribute('src').endswith('simple/whispers.webp')
    tap('swap')
    assert p.locator('.comic-last img').get_attribute('src').endswith('ribbon/whispers.webp')
    tap('zoomEnd')
    assert p.locator('.comic-zoom img').evaluate('async img=>{await img.decode();return img.width>0}')
    p.keyboard.press('Escape')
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
      const last=Object.values(endings).map(e=>e[3]);
      if(last.some(k=>!art[k]||pictures.has(k))||new Set(last).size!==10||Object.keys(art).length!==60)throw Error('final art');
      if(pictures.size!==50||vis.size!==Object.keys(scenes).length||new Set(all.map(r=>r[1])).size!==10)throw Error('coverage');
      return all
    }""")
    assert len(paths)==58
    assert p.evaluate("""async()=>{
      const urls=['ribbon','simple'].flatMap(dir=>Object.keys(ribbonComic.art).map(k=>'assets/manga/'+dir+'/'+k+'.webp'));
      const load=async url=>{
        const img=new Image();img.src=url;
        try{await img.decode()}catch(e){throw Error('decode '+url)}
        if(img.width<690||img.height<430)throw Error(url)
      };
      for(let i=0;i<urls.length;i+=4)await Promise.all(urls.slice(i,i+4).map(load));
      return urls.length===120
    }""")
    for w,h in [(320,568),(844,390),(1280,800)]:
        p.set_viewport_size(dict(width=w,height=h))
        for style in ['ink','simple']:
          if p.locator('main').get_attribute('data-edition')!=style:tap('swap')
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
            const dir=app.dataset.edition==='simple'?'simple':'ribbon';
            if(!$('.comic-end img').src.endsWith(dir+'/'+endings[id][3]+'.webp'))throw Error(id+' illustration');
            tap('retry');
            if(!$('.change'))throw Error('retry '+id)
          }
        }""",paths)
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    assert '完 7/7' in p.locator('.comic-record').inner_text() and '未完 3/3' in p.locator('.comic-record').inner_text()
    assert p.evaluate("record(ribbonComic).finished.length===10&&library.every(b=>!record(b).finished.length)")
    p.locator('.comic-record>summary').tap()
    assert p.locator('.comic-record img').count()==10
    p.locator('.comic-record li summary').first.tap()
    p.locator('.comic-record img').first.scroll_into_view_if_needed()
    assert p.locator('.comic-record img').first.evaluate('async img=>{await img.decode();return img.width>0}')
    tap('style:ink')
    assert p.locator('.comic-record img').first.get_attribute('src').endswith('ribbon/wrist.webp')
    for style in ['ink','simple']:
        p.goto(base+'#manga-'+style)
        p.wait_for_selector('[data-do="manga:style:'+style+'"][aria-pressed=true]')
    p.goto(base+'#extra')
    p.locator('.court-comic').tap()
    tap('start')
    tap('exit')
    assert p.locator('.court-grid').is_visible()
    assert not errors,errors[:5]
    print('PASS',len(paths),'paths per edition, 120 images, 10 endings, 3 sizes, resume, rewind, glossary, both entrances')
    b.close()
