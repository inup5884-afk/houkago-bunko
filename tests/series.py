"""Use real UI handlers to go through every book twice in an empty browser profile."""
import pathlib, sys
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parents[1]/'index.html').as_uri()
shots = '--screens' in sys.argv
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("response",lambda r:errors.append("HTTP "+str(r.status)+" "+r.url) if r.status>=400 else None)
    p.goto(url)
    count=p.evaluate('library.length')
    assert count==28,count
    p.evaluate("""()=>{
     window.expectUI = (ok,m)=>{if(!ok)throw Error(m+' / '+document.body.innerText.slice(-125))};
     window.tapUI = act=>{
       const b=(panel.open?panel:app).querySelector('[data-do="'+act+'"]');
       expectUI(b,'missing '+act);b.click()
     }
     window.firstPath=(id,ok,steps=[])=>{
       let n=nodes[id];
       if(typeof n.next==='number')return ends[n.next].ok===ok?[...steps,id]:null;
       if(typeof n.next==='string')return firstPath(n.next,ok,[...steps,id]);
       for(const a of shownOptions(n,[],[...steps,id])){
          const path=firstPath(a.to,ok,[...steps,id]);
          if(path)return path;
       }
     };
     window.readRoute=(ok)=>{
       const path=firstPath(book.start,ok);expectUI(path,'no route');
       for(let i=0;i<150 && mode!=='ending';i++){
         if(mode==='question'){
           let n=currentNode(),to=path[path.indexOf(n.id)+1];
           let opts=available(n);
           expectUI(opts.length>=2&&opts.length<=4,'options count');
           tapUI('pick:'+opts.findIndex(a=>a.to===to));
         }else tapUI('go');
       }
       expectUI(mode==='ending','did not end');
       expectUI(document.querySelector('.sign').textContent===(ok?'完':'未完'),'wrong label');
     }
     window.openFromIndex=i=>{tapUI('index');tapUI('choose:'+i)}
    }""")
    def shot(key,width=390,height=844):
        if shots:
            p.set_viewport_size({'width':width,'height':height})
            p.wait_for_timeout(380)
            p.screenshot(path='../../work/'+key+'.jpg')
            p.set_viewport_size({'width':390,'height':844})
    for i in range(count):
        p.evaluate("""i=>{
            expectUI(opened(i)&&(!library[i+1]||!opened(i+1)),'wrong initial state '+i);
            if(i===0)openFromIndex(i);
            expectUI(book===library[i],'book switch');
            tapUI('start')
        }""",i)
        if i in [2,6,12,18,25,27]:
            shot('play'+str(i+1))
            shot('desk'+str(i+1),1240,760)
        p.evaluate("""i=>{
            readRoute(false);tapUI('home');
            if(i+1<library.length){
                openFromIndex(i+1);
                expectUI(panel.innerText.includes('鍵のかかった本'),'bad ending unlocked next book');
                tapUI('close');
            }
            openFromIndex(i);tapUI('start');readRoute(true);
            expectUI(unlocked(book),'not cleared');
            if(i+1<library.length){expectUI(opened(i+1),'did not open next');tapUI('choose:'+(i+1))}
        }""",i)
    shot('final')
    p.reload()
    assert p.evaluate('library.every(b=>unlocked(b)&&record(b).finished.length===2)')
    assert p.locator('.display [data-do="choose:27"]').count()==1
    # Follow all regular branches from the beginning using only available actions.
    extra=p.evaluate("""()=>{
      const tap=k=>{
        const root=panel.open?panel:app;
        const btn=root.querySelector('[data-do="'+k+'"]');
        if(!btn)throw Error('Missing button '+k);btn.click()
      };
      const route=(id,goal,path=[])=>{
        const n=nodes[id],next=n.next,here=[...path,id];
        if(typeof next==='number')return goal===next?here:null;
        if(typeof next==='string')return route(next,goal,here);
        for(const item of available(n,here)){
          const found=route(item.to,goal,here);
          if(found)return found
        }
      };
      let found=0;
      for(const [i,b] of library.slice(0,28).entries()){
        const remaining=new Set(b.list);
        while(remaining.size){
          tap('index');tap('choose:'+i);tap('start');
          const end=[...remaining].find(key=>route(book.start,key));
          if(!end)throw Error('Not available '+[...remaining].join(','));
          const path=route(book.start,end);
          remaining.delete(end);
          const limit=path.reduce((sum,_,j)=>sum+routeScene(path,j).pages.length+1,0);
          for(let j=0;j<limit&&mode!=='ending';j++){
            if(mode==='question'){
              const n=currentNode(),to=path[path.indexOf(n.id)+1];
              tap('pick:'+available(n).findIndex(a=>a.to===to))
            }else tap('go');
          }
          if(state.end!==end||!log.finished.includes(end))throw Error('Not saved '+end);
          const expected=book.list.filter(x=>ends[x].ok&&log.finished.includes(x)).length;
          if(tally(book).count!==expected)throw Error('Wrong total '+end);
          tap('home');found++;
        }
      }
      return found
    }""")
    assert extra==333,extra
    p.reload()
    assert p.evaluate('library.length===29 && library.slice(0,28).every(b=>b.list.every(x=>record(b).finished.includes(x)))')
    print('PASS',extra,'main endings through the UI including replay branches')
    assert not errors,errors
    print('PASS',count,'books, incomplete and clear, unlock, persistence, no page errors')
    browser.close()
