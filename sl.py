from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
def run(a):
    w,es=a
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':w,'height':900}); pg.set_default_timeout(9000); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
        pg.goto('https://nils-digital-com.github.io/028-jose-deleon-preview/events/?v=s1'); pg.wait_for_timeout(1200)
        if es: pg.locator('text=Español').first.click(); pg.wait_for_timeout(1200)
        q=pg.locator('#signature'); q.scroll_into_view_if_needed(); f=lambda:pg.evaluate("()=>{const t=document.querySelector('#signature .pgs-track');return [Math.round(t.scrollLeft/t.clientWidth),[...document.querySelectorAll('#signature .pgs-dots i')].findIndex(e=>e.classList.contains('on'))]}")
        r=[w,es,q.locator('.pgs-next').get_attribute('aria-label')]
        for _ in range(3): q.locator('.pgs-next').click(); pg.wait_for_timeout(60)
        pg.wait_for_timeout(1200); r.append(('3 quick',f())); q.locator('.pgs-prev').click(); pg.wait_for_timeout(1000); r.append(('back',f()))
        pg.locator('#signature .pk-go').click(); pg.wait_for_timeout(1500); r.append(pg.locator('.form-pick').inner_text().replace('\n',': ')); r.append(er); b.close(); return r
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(run,[(1440,0),(390,0),(390,1)]): print(r)
