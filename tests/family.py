"""Family sync regression. Uses a local fake receiver, never a real family account."""
from pathlib import Path
import sys, json
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
receiver='https://houkago-reading-notes.inup5884.chatgpt.site/api/reader'
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(viewport=dict(width=390,height=844),locale='ja-JP',is_mobile=True,has_touch=True,reduced_motion='reduce')
    failures=[]
    p.on('pageerror',lambda e:failures.append(str(e)))
    p.set_default_timeout(7500)
    requests=[]
    state={'offline':False,'revoked':False}
    def fake(route):
        r=route.request
        data=json.loads(r.post_data)
        assert not r.headers.get('cookie') and r.method=='POST'
        assert set(data).issubset({'op','code','key','revision','enabled','failed','rows','day'})
        assert len(data['key'])==64
        requests.append(data)
        if state['offline']:
            route.abort()
            return
        ok=not state['revoked']
        route.fulfill(status=200 if ok else 401,headers={'access-control-allow-origin':'*'},json={'ok':ok})
    p.route(receiver,fake)
    p.goto(url)
    p.evaluate("opts.instant=true;opts.sound=false;choose(0);act('start');while(state.p<7)advance()")
    p.wait_for_timeout(250)
    assert p.evaluate("readingTime.read().rows[0].pages===8")
    p.locator('.wordcue').click()
    p.locator('[data-do="words:page"]').click()
    p.locator('.trywords').click()
    p.locator('[data-do^="wordAnswer:"]').first.click()
    p.evaluate("close();while(mode==='read')advance();act('pick:0');while(mode==='read')advance();act('menu')")
    p.wait_for_timeout(150)
    before=p.evaluate("readingTime.read()")
    p.wait_for_timeout(200)
    assert before==p.evaluate("readingTime.read()")
    assert any(r['kind']=='study' and r['words']==2 and r['right']+r['wrong']==1 for r in before['rows'])
    assert any(e['type']=='choice' for r in before['rows'] for e in r['events'])
    assert sum(r['ms'] for r in before['rows'])>100
    assert not requests
    p.evaluate("act('home');act('options')")
    p.locator('[data-do=family]').click()
    p.locator('#family-code').fill('ABCD EFGH 2345')
    p.locator('[data-do=connectFamily]').click()
    assert 'チェック' in p.locator('.pair-message').inner_text() and not requests
    p.locator('#share-agree').check()
    p.locator('[data-do=connectFamily]').click()
    p.wait_for_function("document.querySelector('.family-status')?.textContent.includes('最終同期')")
    assert requests[0]['op']=='pair' and requests[1]['op']=='sync'
    assert requests[1]['rows'][0]['pages']==8
    assert all('code' not in d for d in requests[1:])
    p.locator('[data-do=toggleTime]').click()
    p.wait_for_timeout(180)
    assert not p.evaluate('readingTime.read().enabled')
    p.evaluate("close();choose(0);act('start');advance();close();shelf()")
    assert p.evaluate("readingTime.read().rows")==before['rows']
    p.locator('.sharing').click()
    p.locator('[data-do=toggleTime]').click()
    p.wait_for_timeout(220)
    state['offline']=True
    p.evaluate("close();choose(0);act('start');advance();shelf();act('family');act('syncFamily')")
    p.wait_for_function("document.querySelector('.family-status')?.textContent.includes('通信')")
    retry=requests[-1]
    state['offline']=False
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_function("document.querySelector('.family-status')?.textContent.includes('最終同期')")
    assert requests[-1]['rows']==retry['rows']
    p.evaluate("close()")
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>{
           const s=$('.sharing').getBoundingClientRect(),r=$('.report').getBoundingClientRect();
           return s.left>=r.right&&s.right<=innerWidth
        }"""),w
    p.reload()
    p.wait_for_selector('.sharing')
    p.wait_for_timeout(250)
    state['revoked']=True
    p.evaluate("act('family');act('syncFamily')")
    p.wait_for_function("!document.querySelector('.sharing')")
    assert not p.evaluate("localStorage.getItem('houkago.family.writer.v1')")
    assert p.evaluate("readingTime.read().rows.length>0&&record(library[0]).save")
    assert not failures,failures
    print('PASS reading, study and choice counts, pause, opt-in, offline retry, 4 shelf sizes, revoked device, progress retained')
    b.close()
