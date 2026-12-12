"""Check one-tap replay, common time scales, page stability and small screens."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=320,height=568),has_touch=True,reduced_motion='no-preference')
    p.set_default_timeout(8000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def tap(k):
        p.locator('dialog[open] [data-do="'+k+'"],body:not(:has(dialog[open])) main [data-do="'+k+'"]').first.tap()
    p.goto(url)
    tap('options')
    tap('size:big')
    scroll=p.locator('dialog .scroll')
    y=scroll.evaluate('(el)=>el.scrollTop')
    assert y>0
    tap('speed:all')
    assert scroll.evaluate('(el)=>el.scrollTop')==y
    assert p.evaluate("opts.size===1.16&&opts.instant")
    tap('speed:step')
    tap('toggle')
    assert p.evaluate("!opts.sound && $('.mixswitch').getAttribute('aria-pressed')==='false'")
    tap('toggle')
    tap('close')
    tap('choose:0');tap('start')
    p.wait_for_function("document.querySelector('#art img.show[data-pic=class]')")
    p.evaluate('jump(["open"],0)')
    before=p.locator('.speaker').bounding_box()
    assert p.evaluate("!!complete && !!$('.unprinted')")
    p.wait_for_function("!complete")
    assert p.locator('.speaker').bounding_box()==before
    assert p.evaluate("$('#line').innerText===here().line")
    # Headless tabs can stay visible even while frozen. Exercise the browser
    # notification directly, then restore the actual visibility property.
    tap('auto')
    assert p.evaluate("""()=>{
        if(!auto)return false;
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        return !auto&&state.p===0
    }""")
    p.evaluate("opts.instant=true;jump(['later'],3)")
    assert p.evaluate("""()=>{
        const r=document.createRange();r.selectNodeContents($('.voice'));
        return r.getClientRects().length===1 && $('.speaker small').getBoundingClientRect().right<innerWidth
    }""")
    p.evaluate("jump(['open'],1)")
    tap('auto')
    before=p.evaluate("JSON.stringify(state)")
    tap('listen:snap')
    assert p.evaluate("!auto && activeSample?.src.buffer===samples.get('snap') && !!$('.inline-replay.playing')")
    assert before==p.evaluate("JSON.stringify(state)")
    p.wait_for_function("!document.querySelector('.inline-replay.playing')")
    tap('history')
    assert p.locator('.hist .entry b').all_text_contents()==['美月','美月']
    tap('close')
    p.evaluate("""()=>{
      for(const b of library)record(b).finished=b.list.filter(x=>ends[x].ok);
      revealLastBook();shelf();choose(1);investigate('start');jump(['night2_start'],7)
    }""")
    tap('listen:busyIce')
    assert p.evaluate("!!$('#effects [data-cue=busyIce] span') && here().sfx==='busyIce'")
    assert p.evaluate("getComputedStyle($('#effects .rings'),'::after').animationDelay==='0.685s'")
    tap('sound')
    tap('listen:busyIce')
    assert p.evaluate("!activeSample && state.p===7 && $('.soundstatus').textContent.includes('消音')")
    for w,h in [(320,568),(390,844),(568,320),(844,390),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        issues=p.evaluate("""()=>{
          let issues=[];
          for(let i of [2,3,5,12,14,16,20,27]){
            shelf();choose(i-1);investigate('start');
            const id='night'+i+'_listen',n=nodes[id];jump([book.night.start,id],n.pages.length);
            const q=$('.questions'),rows=[...q.querySelectorAll('.clip')];
            const scale=rows.map((row,j)=>parseFloat(row.style.getPropertyValue('--end'))/effects.bank[n.clips[j][0]].length);
            if(q.scrollHeight-q.clientHeight>2 || q.scrollWidth>q.clientWidth || rows.length!==2 ||
               Math.abs(scale[0]-scale[1])>.001 || rows.some(row=>row.scrollWidth>row.clientWidth+1 ||
                  row.querySelector('.waveform path').getAttribute('d').length<10 ||
                  row.querySelector('.timeline').clientWidth<80)){
              issues.push([id,q.scrollHeight-q.clientHeight,rows.map(row=>row.querySelector('.timeline').clientWidth)])
            }
          }
          return issues
        }""")
        assert not issues,(w,h,issues)
    assert p.evaluate("!activeSample&&!opts.sound")
    tap('sound')
    tap('listen:lateStar')
    assert p.evaluate("!!$('.clip.playing')&&!$('.soundstatus')&&getComputedStyle($('.playing .cursor')).display==='block'")
    tap('listen:twinkle')
    assert p.locator('.clip.playing').count()==1
    assert p.locator('.clip.playing').get_attribute('data-do')=='listen:twinkle'
    p.emulate_media(reduced_motion='reduce')
    assert p.evaluate("getComputedStyle($('.playing .cursor')).display==='none'")
    assert not errors,errors
    print('PASS page replay, auto pause, stable text, settings, 8 waveform pairs at 5 sizes, mute and reduced motion')
    browser.close()
