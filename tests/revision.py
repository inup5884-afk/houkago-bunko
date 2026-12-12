"""Regression tests for saved games, the bookshelf, and reading on smaller screens."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

site = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []

    def new(context=None):
        page = (context or browser.new_context(viewport=dict(width=390, height=844),
                is_mobile=True, has_touch=True, reduced_motion='reduce', locale='ja-JP')).new_page()
        page.set_default_timeout(8500)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(site)
        assert page.evaluate("!!window.libraryReady")
        page.evaluate("opts.instant=true;opts.sound=false")
        return page

    p = new()
    q = new(p.context)
    p.evaluate("choose(0);act('start');saveMark()")
    q.evaluate("act('sound')")
    p.reload()
    assert p.evaluate("record(library[0]).mark.p===0")
    p.evaluate("opts.sound=false;opts.instant=true;choose(0);act('start')")
    q.evaluate("choose(0);act('start');advance();saveMark()")
    p.evaluate("saveMark()")
    assert p.locator('[data-do=keepMark]').is_visible()
    p.evaluate("act('keepMark')")
    assert p.evaluate("log.mark.p===1")
    q.evaluate("advance();saveMark()")
    p.evaluate("saveMark()")
    assert p.locator('[data-do=overwrite]').is_visible()
    p.evaluate("act('overwrite')")
    assert p.evaluate("""()=>{
       const pathToClear=(id,path=[])=>{
        const n=nodes[id],trail=[...path,id];
        if(typeof n.next==='number')return ends[n.next].ok?trail:null;
        if(typeof n.next==='string')return pathToClear(n.next,trail);
        for(const a of available(n,trail)){const path=pathToClear(a.to,trail);if(path)return path}
       };
       const path=pathToClear(book.start);
       for(let i=0;i<230&&mode!=='ending';i++){
         if(mode==='read')advance();
         else pick(available(currentNode()).findIndex(a=>a.to===path[state.path.length]))
       }
       return opened(1)&&log.mark.p===0
    }""")
    q.evaluate("act('sound')")
    p.reload()
    assert p.evaluate("opened(1)&&record(library[0]).mark.p===0&&record(library[0]).save.end")
    p.context.close()

    p = new()
    p.evaluate("""()=>{
       window.storeSet=Storage.prototype.setItem;
       Storage.prototype.setItem=()=>{throw Error('quota')};
       choose(0);act('start');act('saveMark')
    }""")
    assert p.locator('#savewarning').is_visible()
    assert '保存できませんでした' in p.locator('#toast').inner_text()
    assert p.evaluate("!log.mark&&!store.ok()")
    for w,h in [(320,568),(568,320),(390,844)]:
        p.set_viewport_size(dict(width=w, height=h))
        assert p.evaluate("""()=>{
          const bar=$('#savewarning').getBoundingClientRect(),nav=$('.readnav').getBoundingClientRect();
          return nav.bottom<=bar.top&&bar.right<=innerWidth+1
        }"""), (w,h)
    with p.expect_download() as event:
        p.locator('#savewarning [data-do=backup]').click()
    assert event.value.suggested_filename.endswith('.json')
    p.evaluate("Storage.prototype.setItem=storeSet;act('retrySave')")
    assert p.locator('#savewarning').is_hidden()
    p.reload()
    assert p.evaluate("record(library[0]).save.p===0")
    p.evaluate("localStorage.setItem(secret,'broken')")
    p.reload()
    p.evaluate("act('sound')")
    assert p.evaluate("!store.ok()&&localStorage.getItem(secret)==='broken'")
    p.context.close()

    # Historical 1.2 question number, and a 1.4 position following an inserted chapter.
    p = new()
    p.evaluate("""()=>{
       const r=record(library[0]);
       r.read=['open:13'];r.save=r.mark={path:['open'],p:13};
       for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);
       const book4=record(library[3]);
       book4.save=book4.mark={path:['v4_z'],p:2};
       localStorage.setItem(secret,JSON.stringify(db))
    }""")
    p.reload()
    assert p.evaluate("""()=>{
       choose(0);act('goMark');if(mode!=='question'||!$('.questions h2').innerText.includes('どうする'))return false;
       shelf();choose(3);act('goMark');return here().uid==='v4_z:2'&&state.p>2
    }""")
    assert p.evaluate("""()=>{
       opts.instant=true;opts.sound=false;record(lastBook).finished=lastBook.list.slice();
       for(let i=1;i<29;i++){
         shelf();choose(i);investigate('start');saveMark();advance();
         shelf();choose(i);nightMenu();
         if(panel.innerText.includes('undefined'))return false;
         investigate('resume');if(!atNight()||state.p!==1)return false;
         shelf();choose(i);investigate('mark');if(!atNight()||state.p!==0)return false
       }
       return true
    }""")
    assert p.evaluate("""()=>{
       shelf();pos=0;shelf();act('index');act('choose:4');close();
       const at=k=>document.querySelector('.book').dataset.do==='choose:'+k&&pos===k;
       if(!at(4))return false;act('next');if(!at(6))return false;
       pos=0;shelf();act('options');return true
    }""")
    p.set_viewport_size(dict(width=844,height=390))
    p.wait_for_function("oldStep===3")
    assert p.evaluate("close();app.querySelectorAll('.book').length===3")
    assert p.evaluate("""()=>{
       const before=app.querySelectorAll('.tucked').length;
       choose(0);act('sideindex:1');act('side:link1');
       const finish=()=>{while(panel.querySelector('[data-do=sideNext]'))act('sideNext')};
       finish();act('answer:0');finish();close();
       if(app.querySelectorAll('.tucked').length!==before-1)return false;
       choose(1);jump(['blue','cyan','kanon'],5);advance();
       act('side:sleeve');finish();act('answer:0');finish();close();
       if(!$('.waitanswer').innerText.includes('既読'))return false;
       act('branch');return panel.querySelector('.sleevebranch')?.innerText.includes('既読')
    }""")
    assert p.evaluate("""()=>{
       for(const i of [1,2]){
         shelf();choose(i);
         if(i===1){investigate('start');log.finished=[book.night.list[0]]}
         else log.sideSeen={lamp:[0]};
         jump([i===1?'night2_start':'rainy'],11);advance();if(!state.margin)return false;
         advance();if(mode!=='question')return false;saveMark();goMark();back();
         if(!state.margin||!here().line)return false;back();if(state.p!==11||state.margin)return false
       }
       const r=record(library[12]);
       personality.rememberPick(r,'v13_b','v13_ba');personality.rememberPick(r,'v13_a','v13_aa');
       const shared=personality.report().entries.filter(x=>x.name==='魔法で全部の台詞を覚える');
       return shared.length===1&&signals.night4_start[2]===signals.night4_solve[0]&&
          signals.v17_p3[1]===signals.v17_p1[2]&&ends[1002].kind==='true'&&
          bookArt.cover(library[9],9).includes('duet')&&library[1].night.teaser.includes('もしも')
    }""")
    for w,h in [(320,568),(568,320),(390,844),(844,390),(375,667),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        for scale in [1,1.16]:
            assert p.evaluate("""size=>{
                opts.size=size;shelf();choose(0);act('side:quiet');act('sideNext');
                const r=$('.scroll').getBoundingClientRect(),els=panel.querySelectorAll('.silence,.answer');
                return els.length===5&&[...els].every(el=>{
                   const b=el.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1
                })
            }""",scale),(w,h,scale)
    p.evaluate("$('.scroll').style.maxHeight='115px';extras.tick()")
    p.wait_for_timeout(1350)
    assert p.locator('.silence b').inner_text()=='12'
    assert not errors,errors
    p.context.close()
    if site.startswith('http'):
        # Missing scenery must fail before any save. Missing optional ink is harmless.
        for file in ['books/friends.js','books/chapters.js','books/signals.js','reader.js','books/undertones.js']:
            p = browser.new_page(reduced_motion='reduce')
            p.route('**/'+file+'*',lambda route: route.abort())
            p.goto(site)
            if file=='books/undertones.js':
                assert p.evaluate("choose(0);act('start');$('#line').innerText===here().line")
            else:
                assert p.locator('#boot').is_visible(),file
                assert p.evaluate("!window.libraryReady&&!localStorage.getItem('houkago.bunko.v1')")
            p.close()
    print('PASS reading records, migration, all night resumes, new chapters, chart, cover, diagnosis, timer, missing files')
    browser.close()
