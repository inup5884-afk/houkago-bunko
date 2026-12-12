"""Tone changes only when a phrase is read, including after rewinding or changing display preferences."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

site=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,locale='ja-JP',reduced_motion='no-preference')
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(site)
    p.evaluate("""()=>{
        opts.sound=false;
        record(library[0]).finished=[library[0].list.find(id=>ends[id].ok)];
        choose(1);jump(['blue','dent'],3);
        window.tones=[];
        const el=$('.text');
        new MutationObserver(()=>{
          const k=el.dataset.tone;
          if(tones.at(-1)?.[0]!==k)tones.push([k,[...el.querySelectorAll('.inkword')].map(w=>w.firstChild.textContent)])
        }).observe(el,{attributes:true,attributeFilter:['data-tone']});
        window.bounds=()=>['.speaker','#line','#turn'].map(q=>{
          const {x,y,width,height}=$(q).getBoundingClientRect();return [x,y,width,height]
        });
        window.before=bounds()
    }""")
    p.wait_for_function("!complete")
    assert p.evaluate("tones.map(a=>a[0]).join(',')==='joy,ache' && tones[0][1][0]==='う' && !tones[0][1][1] && tones[1][1][1]==='最'"),p.evaluate("tones")
    assert p.evaluate("$('#line').innerText===here().line && JSON.stringify(bounds())===JSON.stringify(before)")
    p.evaluate("act('history')")
    assert p.locator('.entry').last.get_attribute('data-tone')=='ache'
    assert p.locator('.entry').last.locator('.inkword').all_text_contents()==['うれしかった','最初は。']
    p.evaluate("close();back();finishText();advance();finishText()")
    assert p.evaluate("$('.text').dataset.tone==='ache'&&$('#line').innerText===here().line")
    p.evaluate("act('saveMark');setVisual('off')")
    assert p.evaluate("""()=>{
        const c=q=>getComputedStyle($(q)).color;
        return !voiceInk.pause('ache')&&c('#line')===c('.inkword')&&c('.speaker')===c('.voice')
    }""")
    p.evaluate("setVisual('soft')")
    assert p.evaluate("!voiceInk.pause('ache')&&getComputedStyle($('#line')).color!==getComputedStyle($('.inkword')).color")
    p.evaluate("setVisual('full');opts.instant=true;persist()")
    p.reload()
    p.evaluate("choose(1);act('goMark')")
    assert p.evaluate("state.p===3&&$('.text').dataset.tone==='ache'&&!complete")
    p.evaluate("jump(['blue'],14)")
    assert p.locator('.voice').inner_text()=='花音'
    assert p.locator('.inkword').all_text_contents()==['ずるいんだけどさ','半分ずつ']
    p.evaluate("jump(['blue'],13)")
    assert p.locator('.text[data-tone],.inkword').count()==0
    p.emulate_media(reduced_motion='reduce')
    p.evaluate("opts.instant=false;shelf();choose(0);act('start')")
    assert p.evaluate("!complete&&$('.text').dataset.tone==='flutter' && !$('.voice').getAnimations({subtree:true}).length")
    p.evaluate("extras.input('side','quiet');extras.input('sideNext')")
    assert p.locator('.sidebody .inkword').inner_text()=='今、聞く'
    p.evaluate("close();opts.size=1.16;opts.instant=true;jump(['open'],0)")
    for width,height in ((320,568),(568,320),(390,844),(844,390),(1366,768)):
        p.set_viewport_size(dict(width=width,height=height))
        issues=p.evaluate("""()=>{
          const bad=[],section=$('.text'),line=$('#line');
          for(const n of Object.values(nodes))for(const [j,page] of n.pages.entries()){
            if(!voiceInk.score(page).length)continue;
            document.body.dataset.short=/^(v|art|memory)[0-9]+$/.test(page.pic)?'yes':'no';
            $('.hud>div').innerHTML='<small>'+page.place+'</small><div>'+n.title+'</div>';
            $('.speaker').innerHTML='<span class="voice">'+(page.who||'主人公')+'</span><i></i>'+pageReplay(page.sfx)+'<small>02 / 12</small>';
            line.replaceChildren();writeLine(page);
            let r=section.getBoundingClientRect(),range=document.createRange();
            range.selectNodeContents(line);
            // Japanese closing punctuation can hang slightly into the page margin.
            if(line.innerText!==page.line||[...range.getClientRects()].some(box=>box.left<3||box.right>innerWidth-3)||
               r.top<$('.hud>div').getBoundingClientRect().bottom+2||r.bottom>$('.readnav').getBoundingClientRect().top+1||
               $('.speaker small').getBoundingClientRect().right>innerWidth)bad.push([n.id,j+1])
          }
          return bad
        }""")
        assert not issues,(width,issues[:8])
    assert not errors,errors
    print('PASS subtle changes on cue, stable text, history, save, three visual settings, reduced motion, side stories and 313 pages at five sizes')
    browser.close()
