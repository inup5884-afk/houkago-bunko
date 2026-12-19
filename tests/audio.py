"""Test page cues, playback, the mixer, and sound clues using a fresh Chromium profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    def tap(k):
        p.locator('dialog[open] [data-do="'+k+'"],body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    def shot(name):
        if '--screens' in sys.argv:
            p.wait_for_timeout(230)
            p.screenshot(path='../../work/mix-'+name+'.jpg')
    def slide(key,n):
        p.locator('#'+key).evaluate("(el,n)=>{el.value=n; el.dispatchEvent(new Event('input',{bubbles:true}))}",n)
    p.goto(url)
    assert p.evaluate("!ctx")
    for w,h in [(320,568),(360,640),(390,844),(568,320),(667,375),(768,1024),(1024,768),(1280,800)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>{
          let rect=q=>document.querySelector(q).getBoundingClientRect();
          const v=rect('.version'),s=rect('.report');
          const range=document.createRange();range.selectNodeContents(document.querySelector('.mast h1'));
          const m=range.getBoundingClientRect();
          return v.left>=s.right-1 && (v.bottom<=m.top || v.left>=m.right || getComputedStyle(document.querySelector('.mast h1')).display==='none' );
        }"""),(w,h)
        if w in (320,390,1280):shot('shelf'+str(w))
    p.set_viewport_size(dict(width=390,height=844))
    tap('release:shelf')
    assert 'Ver. 1.13.0' in p.locator('dialog h2').inner_text()
    shot('version')
    tap('close')
    tap('options')
    shot('settings')
    p.wait_for_function("ctx?.state==='running'")
    p.evaluate("""()=>{
      window.meterNode=ctx.createAnalyser();meterNode.fftSize=1024;master.connect(meterNode);
      window.level=()=>{let a=new Float32Array(meterNode.fftSize);meterNode.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))};
      window.listenFor=async ms=>{
        const start=ctx.currentTime;
        let out=[];
        while((ctx.currentTime-start)*1000<ms){
          out.push([ctx.currentTime-start,level()]);
          await new Promise(r=>setTimeout(r,14))
        }return out
      }
    }""")
    slide('bgm',0)
    p.wait_for_timeout(440)
    readings=p.evaluate("()=>{act('listen:busy');return listenFor(1200)}")
    def peak(lo,hi):
        return max(y for x,y in readings if lo<x<hi)
    assert peak(.16,.34)>.003 and peak(.77,.94)>.003 and peak(.49,.61)<.0005,readings
    print('PASS audio output - two distinct hang-up tones with a pause')
    slide('fx',0)
    tap('listen:ice')
    assert p.evaluate("level()<.0002")
    slide('bgm',61)
    slide('fx',84)
    tap('fear:soft')
    tap('release:settings')
    tap('options')
    tap('close')
    p.reload()
    assert p.evaluate("opts.bgm===61 && opts.fx===84 && opts.fear==='soft'")
    tap('choose:0');tap('start');tap('go')
    assert p.evaluate("here().sfx==='snap' && samples.has('snap') && current==='spring'")
    tap('history')
    tap('listen:snap')
    tap('close')
    tap('menu');tap('home')
    p.evaluate("""()=>{
       for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);
       choose(1)
    }""")
    tap('night');tap('investigate:start')
    p.evaluate("()=>{for(let i=1;i<=7;i++)advance()}")
    assert p.evaluate("current==='hush'&&here().sfx==='busyIce'&&samples.has('busyIce')")
    tap('go')
    assert p.evaluate("current==='haunt'")
    p.evaluate("""()=>{window.meterNode=ctx.createAnalyser();master.connect(meterNode);
      window.level=()=>{let a=new Float32Array(meterNode.fftSize);meterNode.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}
    }""")
    p.wait_for_function("!activeSample&&level()>.0006")
    tap('menu');tap('options')
    tap('fear:off')
    assert p.evaluate("current==='night'&&!cue('behind')")
    tap('fear:normal')
    assert p.evaluate("current==='haunt'")
    tap('close')
    p.evaluate("()=>{while(mode==='read')advance()}")
    assert p.evaluate("current==='pulse'")
    tap('pick:0')
    p.evaluate("()=>{while(mode==='read')advance()}")
    p.evaluate("()=>{pick(available(currentNode()).findIndex(a=>a.to==='night2_ice'));while(mode==='read')advance()}")
    assert p.evaluate("currentNode().id==='night2_ice'")
    shot('four')
    tap('pick:3')
    p.evaluate("()=>{while(mode==='read')advance()}")
    assert p.locator('main .comparison button').count()==2
    shot('puzzle')
    snapshot=p.evaluate("JSON.stringify(state)")
    tap('listen:busyIce');tap('listen:glock')
    assert snapshot==p.evaluate("JSON.stringify(state)")
    assert p.evaluate("activeSample.src.buffer===samples.get('glock')")
    tap('clues')
    shot('clues')
    tap('listen:busyIce')
    tap('close')
    tap('sound')
    assert p.evaluate("!opts.sound&&!activeSample&&current==='silent'")
    tap('pick:1')
    p.evaluate("()=>{while(mode==='read')advance()}")
    assert '完'==p.locator('.sign').inner_text()
    assert p.evaluate("!activeSample")
    tap('home')
    tap('sound')
    assert p.evaluate("opts.sound&&current==='night'")
    p.set_viewport_size(dict(width=320,height=568))
    tap('options')
    shot('settings320')
    assert p.evaluate("document.querySelector('.scroll').scrollWidth<=document.querySelector('.scroll').clientWidth")
    tap('close')
    for no in [2,3,5,12,14,16,20,27]:
        r=p.evaluate("""v=>{
          shelf();choose(v-1);investigate('start');opts.size=1.16;
          const id='night'+v+'_listen';
          jump([book.night.start,id],nodes[id].pages.length);
          const q=$('.questions'),a=q.getBoundingClientRect();
          return [q.scrollWidth<=q.clientWidth+1,available(currentNode()).length,current==='hush',
                  a.bottom<=$('.readnav').getBoundingClientRect().top]
        }""",no)
        assert r==[True,2,True,True],(no,r)
        if no==16:shot('inner')
    assert not errors,errors
    print('PASS 8 listening branches, silent play, clue and history replay, fear modes, volume, persistence, version')
    browser.close()
