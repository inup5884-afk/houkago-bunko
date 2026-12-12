"""Reach every night ending and the final book through actual controls in a clean profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    def shot(name):
        if '--screens' in sys.argv:
            p.wait_for_timeout(220)
            p.screenshot(path='../../work/audit-'+name+'.jpg')
    p.goto(url)
    p.evaluate("""()=>{
      window.check=(c,m)=>{if(!c)throw Error(m+' '+document.body.innerText.slice(-130))};
      window.tap=k=>{
        const el=(panel.open?panel:app).querySelector('[data-do="'+k+'"]');
        check(el,'button '+k);el.click()
      };
      window.go=()=>{for(let i=0;i<80&&mode==='read';i++)tap('go')};
      window.volumeAt=i=>{tap('index');tap('choose:'+i)};
      window.findPath=(id,x,path=[])=>{
        const n=nodes[id],next=n.next,h=[...path,id];
        if(typeof next==='number')return next===x?h:null;
        if(typeof next==='string')return findPath(next,x,h);
        for(const item of available(n,h)){
          const found=findPath(item.to,x,h);if(found)return found
        }
      };
      window.finishRoute=x=>{
        const path=findPath(readingBook().start,x);check(path,'path '+x);
        for(let j=0;j<40&&mode!=='ending';j++){
          go();if(mode==='ending')break;
          const n=currentNode(),to=path[path.indexOf(n.id)+1];
          const options=available(n);check(options.length>=2&&options.length<=4,'option count');
          tap('pick:'+options.findIndex(a=>a.to===to))
        }
        check(state.end===x&&log.finished.includes(x)&&mode==='ending','ended '+x)
      };
      check(library.length===28,'secret should start locked');
      record(library[0]).finished=[4];
      volumeAt(1);check(!panel.querySelector('[data-do=night]'),'not unlocked');tap('close');
      for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok&&x!==10019);
      check(!revealLastBook()&&library.length===28,'missing a single ending');
      volumeAt(0);tap('start');finishRoute(10019);
      check(library.length===29&&library[28]===lastBook,'secret unlocked');
      check(app.querySelector('[data-do="choose:28"]'),'secret link')
    }""")
    shot('unlocked')
    p.evaluate("""()=>{
      tap('choose:28');tap('close');shelf()
    }""")
    shot('secret')
    p.evaluate("""()=>{
      for(const id of lastBook.list){volumeAt(28);tap('start');finishRoute(id);tap('home')}
      volumeAt(28);tap('extras:28:book:0');tap('leaf:28:book:0:2');
      check(panel.querySelectorAll('img').length===6,'secret gallery');tap('close');
      volumeAt(1);tap('start');tap('go');tap('menu');tap('saveMark');
      window.original=JSON.stringify(log.save);tap('menu');tap('home');
      volumeAt(1);tap('night')
    }""")
    shot('night')
    p.evaluate("()=>{tap('investigate:start');go();tap('pick:0');go();tap('pick:0');go()}")
    shot('choices')
    p.evaluate("()=>{check(cluesHere().length===2,'two clues');tap('clues')}")
    shot('evidence')
    p.evaluate("""()=>{
      tap('close');tap('branch');tap('to:night2_call');check(cluesHere().length===1,'rewind');
      tap('menu');tap('saveMark');tap('menu');tap('home');
      volumeAt(1);check(JSON.stringify(log.save)===original,'main save');tap('goMark');
      check(!atNight()&&state.p===1,'main bookmark');tap('menu');tap('home');
      volumeAt(1);tap('night');tap('investigate:mark');check(atNight()&&cluesHere().length===1,'night bookmark');
      tap('menu');tap('home');volumeAt(1);tap('night');tap('investigate:resume');
      check(atNight()&&currentNode().id==='night2_call','resume');tap('menu');tap('home')
    }""")
    total=p.evaluate("""()=>{
      let count=0;
      for(const [i,b] of library.entries()){
        if(!b.night)continue;
        const stored=JSON.stringify(record(b));
        for(const x of b.night.list){
          volumeAt(i);tap('night');tap('investigate:start');finishRoute(x);tap('home');count++
        }
        check(stored===JSON.stringify(record(b)),'night changed main '+b.id)
      }
      volumeAt(1);tap('night');tap('investigate:branch');
      return count
    }""")
    assert total==103,total
    shot('tree')
    p.evaluate("""()=>{
      tap('compact');tap('mapback');tap('to:night2_start');
      check(atNight()&&currentNode().id==='night2_start','resumed chart');
      tap('menu');tap('home');volumeAt(1);tap('extras:1:book:0');tap('leaf:1:book:0:1')
    }""")
    shot('diary')
    p.reload()
    assert p.evaluate("""()=>library.length===29&&library.slice(1).every(b=>!b.night||b.night.list.every(x=>record(b.night).finished.includes(x)))""")
    assert not errors,errors
    print('PASS secret unlock, 5 secret endings, both bookmarks, chart, clues, diary,',total,'night endings')
    browser.close()
