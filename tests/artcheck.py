"""Check the detail layer follows the actual cropped picture as the window rotates."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce',locale='ja-JP')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.set_default_timeout(5000)
    p.evaluate("""()=>{
        opts.instant=true;opts.sound=false;
        for(const b of library)record(b).finished=b.list.filter(id=>ends[id].ok);
        revealLastBook();record(lastBook).finished=lastBook.list.filter(id=>ends[id].ok);
        window.showBook=i=>{shelf();choose(i-1);act('start')};
        window.aligned=()=>{
            const svg=$('#traces .inpicture'),img=art.lastElementChild;
            if(!svg||!img||img.dataset.pic!==here().pic||svg.dataset.for!==img.dataset.pic)return false;
            const a=svg.getBoundingClientRect(),b=img.getBoundingClientRect();
            const style=getComputedStyle(img),width=b.width,height=b.height;
            const [x,y]=style.objectPosition.split(' ').map(parseFloat).map(f=>f/100);
            return getComputedStyle(svg).visibility==='visible'&&
              Math.abs(a.left+x*a.width-b.left-x*width)<1&&Math.abs(a.top+y*a.height-b.top-y*height)<1&&
              Math.abs(a.width/a.height-img.naturalWidth/img.naturalHeight)<.001&&
              Math.min(Math.abs(width-a.width),Math.abs(height-a.height))<1
        }
    }""")
    for i in range(1,30):
        p.evaluate("i=>showBook(i)",i)
        p.wait_for_function('aligned()')
        if i in [1,2,3,4,29]:
            for w,h in [(844,390),(1366,768),(768,1024),(320,568),(390,844)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_function('aligned()')
        if '--screens' in sys.argv and i in [1,2,3,4,22,26,29]:
            p.screenshot(path=f'../../work/pic{i}.jpg',quality=95)
    p.evaluate("shelf()")
    assert not p.locator('#traces svg').count()
    assert not errors,errors
    print("PASS illustration alignment on 29 openings, 5 screen sizes, desktop and rotated phones")
    browser.close()
