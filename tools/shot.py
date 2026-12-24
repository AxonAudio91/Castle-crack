import pathlib, sys
from playwright.sync_api import sync_playwright
url = (pathlib.Path(__file__).parent.parent / 'www/index.html').resolve().as_uri()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':390,'height':844}, has_touch=True)
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(url); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/s0.png')
    for i,(lv,sec) in enumerate([(1,0),(13,14),(12,22),(33,9)]):
        pg.evaluate(f'__test.start({lv}); __test.step({sec})'); pg.wait_for_timeout(300)
        pg.screenshot(path=f'/tmp/s{i+1}.png')
    pg.evaluate('__test.start(1)'); pg.wait_for_timeout(500)
    a=pg.evaluate('__test.onHud(0)'); c=pg.evaluate('__test.onHud(1)')
    pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move(*c,steps=8); pg.mouse.up()
    print('strade dopo trascinamento:', pg.evaluate('__test.game.links.length'))
    my=(a[1]+c[1])/2
    pg.mouse.move(a[0]-93,my); pg.mouse.down(); pg.mouse.move(a[0]+90,my,steps=10); pg.mouse.up()
    print('strade dopo taglio:', pg.evaluate('__test.game.links.length'))
    pg.evaluate('__test.start(3); __test.step(120)'); pg.wait_for_timeout(2500); pg.screenshot(path='/tmp/s5.png')
    print('esito:', pg.evaluate('__test.game.over'), 'errori:', errs)
    b.close()
