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
    p.wait_for_selector('.comic-choices')
    p.evaluate("opts.sound=false;opts.comicStyle='simple';persist()")
    assert p.locator('.comic-card strong').all_text_contents()==['写真にいない私','ベルと星くず駅','ベルと海底郵便局']
    shot('choose')
    tap('open:tide')
    assert '前作の真の結末を読むと' in p.locator('.comic-stamps').inner_text()
    tap('open')
    tap('open:ink')
    assert p.locator('.comic-record img').count()==0
    tap('start')
    assert p.locator('.comic-dots button').count()==2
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
    before=p.evaluate("JSON.stringify(record(ribbonComic))")
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    tap('open:simple')
    assert p.locator('.comic-intro h3').inner_text()=='ベルと星くず駅'
    assert p.locator('[data-do="manga:resume"]').count()==0
    assert '完 0/8' in p.locator('.comic-record').inner_text()
    shot('star-intro')
    tap('start')
    assert p.locator('.comic-picture img').first.get_attribute('src').startswith('assets/manga/stars/')
    shot('star-start')
    assert p.locator('.comic-dots button').count()==2
    tap('cycle')
    shot('star-fork')
    tap('next')
    assert p.locator('.comic-cell').first.get_attribute('data-art')=='counter'
    assert p.locator('.comic-dots button').count()==3
    tap('line:1')
    tap('exit')
    p.reload()
    p.locator('.manga-link').tap()
    tap('open:ink')
    assert p.evaluate("JSON.stringify(record(ribbonComic))")==before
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
    tap('exit')
    first_ends=p.evaluate("record(ribbonComic).finished.slice()")
    p.locator('.manga-link').tap()
    tap('open:simple')
    tap('resume')
    assert '手袋さん' in p.locator('.change strong').inner_text()
    tap('line:2')
    tap('next')
    tap('next')
    assert 'BAD END' in p.locator('.comic-end').inner_text()
    assert p.locator('.comic-stamps').inner_text().count('★')==0
    shot('star-nap')
    tap('retry')
    assert p.locator('.comic-dots button').count()==3
    tap('back')
    tap('line:0')
    tap('next')
    shot('star-train')
    assert p.evaluate("['夜行列車','若草色','夜勤'].every(term=>wordBook.learned().some(w=>w.word===term))")
    assert p.locator('.comic-cell').first.get_attribute('data-art')=='cover'
    p.locator('.inline-term').first.tap()
    assert '読み方と意味' in p.locator('dialog').inner_text()
    p.locator('dialog .round').first.tap()
    assert p.locator('.comic-dots button').count()==2
    def follow(*steps):
        for i in steps:
            if i is not None:tap('line:'+str(i))
            tap('next')
    follow(0,1,0,0,None,1,None)
    assert 'CLEAR' in p.locator('.comic-end').inner_text()
    assert p.locator('.comic-stamps').inner_text().count('★')==1
    tap('restart')
    follow(1)
    assert p.locator('.comic-dots button').count()==4
    follow(0,1,1,1,None,0)
    assert p.locator('.strip-heading h2').inner_text()=='一番線のベンチ'
    assert p.locator('.comic-dots button').count()==2
    follow(0,None)
    assert p.locator('.comic-stamps').inner_text().count('★')==2
    tap('retry')
    assert p.locator('.comic-dots button').count()==3
    follow(2,None,None)
    assert 'TRUE END' in p.locator('.comic-end').inner_text()
    assert p.evaluate("record(ribbonComic).finished")==first_ends
    shot('star-true')
    star_ends=p.evaluate("record(starComic).finished.slice()")
    tap('exit')
    tap('open:tide')
    assert '完 0/8' in p.locator('.comic-record').inner_text()
    assert '青い舟' in p.locator('.comic-stamps').inner_text()
    shot('tide')
    tap('start')
    assert p.locator('.comic-dots button').count()==2
    tap('next')
    assert p.locator('.comic-dots button').count()==3
    shot('tide-depth')
    tap('line:2')
    tap('exit')
    p.reload()
    tap('open:tide')
    tap('resume')
    assert '隠れ' in p.locator('.change strong').inner_text()
    follow(None,None)
    assert 'BAD END' in p.locator('.comic-end').inner_text()
    assert '★' not in p.locator('.comic-stamps').inner_text()
    tap('restart')
    follow(0,0,0,1,0,None)
    assert 'CLEAR' in p.locator('.comic-end').inner_text()
    assert p.locator('.comic-stamps').inner_text().count('★')==1
    tap('restart')
    follow(1,2,1,1)
    assert p.locator('.comic-dots button').count()==3
    follow(0,0,None)
    assert p.locator('.comic-stamps').inner_text().count('★')==2
    tap('restart')
    follow(1,3,1,3)
    assert p.locator('.comic-dots button').count()==3
    follow(2,None,None)
    assert 'TRUE END' in p.locator('.comic-end').inner_text()
    assert p.evaluate("record(starComic).finished")==star_ends
    shot('tide-true')
    # Enumerate the three scripts independently, then walk each path through the real UI.
    scripts=p.evaluate("""()=>[ribbonComic,starComic,tideComic].map(({art,scenes,endings,id:bookId})=>{
      const all=[],pictures=new Set(),vis=new Set();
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
      const n=last.length;
      if(last.some(k=>!art[k]||pictures.has(k))||new Set(last).size!==n||Object.keys(art).length!==(bookId==='comic-tide'?76:60))throw Error('final art');
      if(pictures.size!==Object.keys(art).length-n||vis.size!==Object.keys(scenes).length||new Set(all.map(r=>r[1])).size!==n)throw Error('coverage');
      return all
    })""")
    assert list(map(len,scripts))==[58,155,663]
    assert p.evaluate("""async()=>{
      const urls=[['ribbon',ribbonComic],['stars',starComic],['tide',tideComic]].flatMap(([dir,story])=>Object.keys(story.art).map(k=>'assets/manga/'+dir+'/'+k+'.webp'));
      const load=async url=>{
        const img=new Image();img.src=url;
        try{await img.decode()}catch(e){throw Error('decode '+url)}
        if(img.width<690||img.height<430)throw Error(url)
      };
      for(let i=0;i<urls.length;i+=4)await Promise.all(urls.slice(i,i+4).map(load));
      return urls.length===196
    }""")
    for style,paths in zip(['ink','simple','tide'],scripts):
        tap('exit')
        p.locator('.manga-link').tap()
        tap('open:'+style)
        tap('start')
        for w,h in [(320,568),(844,390),(1280,800)]:
          p.set_viewport_size(dict(width=w,height=h))
          p.evaluate("""paths=>{
          const tap=a=>{const el=app.querySelector('[data-do="manga:'+a+'"]');if(!el)throw Error(a);el.click()};
          const {scenes,endings}={ink:ribbonComic,simple:starComic,tide:tideComic}[app.dataset.edition];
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
            const dir={ink:'ribbon',simple:'stars',tide:'tide'}[app.dataset.edition];
            if(!$('.comic-end img').src.endsWith(dir+'/'+endings[id][3]+'.webp'))throw Error(id+' illustration');
            tap('retry');
            if(!$('.change'))throw Error('retry '+id)
          }
        }""",paths)
    tap('exit')
    p.reload()
    assert p.evaluate('window.libraryReady===true'), (errors[:5],p.locator('body').inner_text()[:150])
    p.locator('.manga-link').tap()
    tap('open:ink')
    assert '完 7/7' in p.locator('.comic-record').inner_text() and '未完 3/3' in p.locator('.comic-record').inner_text()
    assert p.evaluate("record(ribbonComic).finished.length===10&&library.every(b=>!record(b).finished.length)")
    p.locator('.comic-record>summary').tap()
    assert p.locator('.comic-record img').count()==10
    p.locator('.comic-record li summary').first.tap()
    p.locator('.comic-record img').first.scroll_into_view_if_needed()
    assert p.locator('.comic-record img').first.evaluate('async img=>{await img.decode();return img.width>0}')
    assert p.locator('.comic-record img').first.get_attribute('src').endswith('ribbon/wrist.webp')
    tap('open')
    tap('open:simple')
    assert p.locator('.comic-record img').count()==12
    assert '完 8/8' in p.locator('.comic-record').inner_text() and '未完 4/4' in p.locator('.comic-record').inner_text()
    assert p.locator('.comic-stamps').inner_text().count('★')==2
    tap('open')
    tap('open:tide')
    assert p.locator('.comic-record img').count()==12
    assert '完 8/8' in p.locator('.comic-record').inner_text() and '未完 4/4' in p.locator('.comic-record').inner_text()
    for style in ['ink','simple','stars','tide']:
        p.goto(base+'#manga-'+style)
        p.wait_for_selector('.comic-intro.'+('simple' if style=='stars' else style))
    p.goto(base+'#extra')
    p.locator('.court-comic').tap()
    tap('open:simple')
    tap('start')
    tap('exit')
    assert p.locator('.court-grid').is_visible()
    assert not errors,errors[:5]
    print('PASS',list(map(len,scripts)),'paths, 196 images, 34 endings, 3 sizes, independent saves, stamp gates, glossary, both entrances')
    b.close()
