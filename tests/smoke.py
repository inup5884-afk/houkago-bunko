"""Run python tests/smoke.py [URL] with Playwright and Chromium installed."""
import sys, pathlib
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parents[1]/'index.html').as_uri()
def test(pw):
    br=pw.chromium.launch()
    for size in [(1280,800),(390,844)]:
        p=br.new_page(viewport=dict(zip(('width','height'),size)),reduced_motion='reduce')
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(7000)
        p.goto(url)
        def tap(k):p.locator('[data-do="'+k+'"]').last.click()
        def go():
            for _ in range(100):
                if not p.locator('main.read').count():return
                p.keyboard.press('ArrowRight')
            raise AssertionError('no choice or ending')
        def shot(k):
            if '--screens' in sys.argv:
                p.wait_for_timeout(180)
                p.screenshot(path='../../work/'+k+str(size[0])+'.jpg')
        shot('shelf')
        tap('choose:1');assert '鍵のかかった本' in p.inner_text('dialog');tap('close')
        tap('choose:0');shot('detail');tap('start');shot('scene')
        go();shot('pick')
        assert p.locator('.questions button').count()==3
        tap('pick:2');go();shot('bad')
        assert p.locator('.sign').inner_text()=='未完'
        assert 'BAD END' in p.inner_text('main')
        tap('home');tap('choose:1');assert '鍵のかかった本' in p.inner_text('dialog')
        tap('close');tap('choose:0');tap('retry')
        assert p.locator('.questions button').count()==3
        tap('pick:0');go();tap('pick:0');go();tap('pick:0');go();tap('pick:0');go();shot('good')
        assert p.locator('.sign').inner_text()=='完'
        assert 'CLEAR' in p.inner_text('main')
        tap('start');go();assert p.locator('.questions button').count()==4
        tap('pick:3');p.reload();tap('choose:0');tap('continue')
        assert '裏返った金曜日' in p.inner_text('main')
        tap('menu');tap('home')
        tap('choose:1');tap('start');go()
        assert p.locator('.questions button').count()==3
        tap('pick:0');go();tap('pick:0');go();tap('pick:0');go();tap('pick:0');go()
        assert p.locator('.sign').inner_text()=='完'
        assert not errors,errors
        print('Playwright PASS',size)
        p.close()
    br.close()
if __name__=='__main__':
    with sync_playwright() as pw:test(pw)
