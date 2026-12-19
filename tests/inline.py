"""Tap and keyboard checks for the inline dictionary, including saved locations."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=390,height=844),locale='ja-JP',
                       is_mobile=True,has_touch=True,reduced_motion='reduce')
    failures=[]
    p.on('pageerror',lambda exc: failures.append(str(exc)))
    p.set_default_timeout(8000)
    p.goto(url)
    p.wait_for_function("window.libraryReady===true")
    p.evaluate("opts.sound=false;opts.instant=true;choose(0);act('start');while(state.p<7)advance();act('auto')")
    saved=p.evaluate("JSON.stringify(log.save)")
    p.locator('[data-do="gloss:動揺"]').tap()
    assert p.evaluate("!auto && state.p===7 && panel.open")
    assert p.locator('.lesson h3 small').inner_text()=='どうよう'
    assert p.locator('.lesson').count()==1
    p.locator('.quickword .primary').tap()
    assert p.evaluate("JSON.stringify(log.save)")==saved
    assert p.evaluate("readingTime.read().rows.reduce((n,r)=>n+r.words,0)") == 1
    p.locator('[data-do="gloss:途端"]').press('Enter')
    assert p.locator('.lesson h3 small').inner_text()=='とたん'
    p.keyboard.press('Escape')
    p.wait_for_function('!panel.open')
    p.evaluate("while(state.p<currentNode().pages.length-1)advance()")
    p.locator('[data-do="gloss:逡巡"]').press('Space')
    assert p.locator('.lesson h3 small').inner_text()=='しゅんじゅん'
    p.locator('.quickword .primary').tap()
    saved=p.evaluate("JSON.stringify(log.save)")
    p.reload()
    p.evaluate("choose(0);act('continue');act('history')")
    y=p.evaluate("panel.querySelector('.scroll').scrollTop")
    assert y>0
    p.locator('#panel [data-do="gloss:逡巡"]').tap()
    p.locator('.quickword .primary').tap()
    assert p.evaluate("panel.classList.contains('hist')")
    assert abs(y-p.evaluate("panel.querySelector('.scroll').scrollTop"))<2
    p.evaluate("close();act('menu')")
    p.locator('.wordlink').tap()
    p.locator('.trykana').tap()
    for i in range(3):
        assert p.evaluate("""wrong=>{
          const word=wordBook.learned().find(w=>w.word===$('.cluedef').innerText);
          const buttons=[...panel.querySelectorAll('[data-do^="wordAnswer:"]')];
          if(new Set(buttons.map(b=>b.innerText)).size!==3)return false;
          buttons.find(b=>(b.innerText===word.kana)!==wrong).click();
          return $('.lesson h3 small').innerText===word.kana
        }""",i==0)
        p.locator('[data-do="nextword"]').tap()
    assert '3問中、2問正解' in p.locator('dialog').inner_text()
    assert p.evaluate('JSON.stringify(log.save)')==saved
    p.evaluate("close();jump(['blue'],17)")
    p.locator('[data-do="gloss:見抜いた"]').tap()
    assert '見抜く（みぬく）' in p.locator('.baseword').inner_text()
    assert p.locator('.lesson h3 small').inner_text()=='みぬいた'
    assert p.locator('.lesson strong').inner_text()=='見抜いた'
    p.evaluate('close()')
    # Exercise every spelling in real story pages, including repeat visits.
    counts=p.evaluate("""()=>{
      const entries=new Map(),cell=document.createElement('p');
      for(const n of [...Object.values(nodes),...returnsByEdge.values(),...schoolTales.scenes]){
        for(const page of n.pages){
          cell.replaceChildren();
          wordBook.typeset(cell,page.line,pen.score(page));
          if(cell.textContent!==page.line)throw Error('Text changed '+n.id);
          const terms=cell.querySelectorAll('.inline-term');
          if(terms.length<wordBook.onPage(page).length)throw Error(n.id);
          for(const el of terms)entries.set(el.dataset.do,el.textContent)
        }
      }
      for(const comic of [ribbonComic,starComic,tideComic]){
        for(const scene of Object.values(comic.scenes)){
          for(const [,caption,,line] of scene.frames){
            for(const text of [caption,line])if(text){
              cell.replaceChildren();
              wordBook.typeset(cell,text,[]);
              if(cell.textContent!==text)throw Error('Text changed '+scene.title);
              for(const el of cell.querySelectorAll('.inline-term'))entries.set(el.dataset.do,el.textContent)
            }
          }
        }
      }
      const found=new Set();
      for(const [action,form] of entries){
        act(action);
        if(!$('.lesson strong')||!$('.lesson h3 small').textContent||
           !$('.lesson h3').textContent.startsWith(form))throw Error(form);
        const word=wordList.find(w=>w.meaning===$('.lesson p').textContent);
        if(!word||!$('.lesson strong').textContent.includes(word.form))throw Error('Example '+form);
        found.add(word.word);close()
      }
      return [found.size,entries.size]
    }""")
    assert counts[0]==240,counts
    assert not failures, failures
    print('PASS touch, keyboard, auto pause, history, quiz, reload,',counts[0],'entries,',counts[1],'forms')
    browser.close()
