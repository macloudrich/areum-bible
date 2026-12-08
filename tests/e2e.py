import sys, json
from playwright.sync_api import sync_playwright
B='http://localhost:8765/'
errs=[]; ok=[]
def check(name,cond,extra=''):
    ok.append((name,bool(cond))); print(('PASS' if cond else 'FAIL'),name,extra)
with sync_playwright() as p:
    br=p.chromium.launch()
    ctx=br.new_context(viewport={'width':390,'height':800},device_scale_factor=2,permissions=['clipboard-read','clipboard-write'])
    pg=ctx.new_page()
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'index.html'); pg.wait_for_selector('.gospel')
    pg.screenshot(path='/tmp/shots/home.png')
    check('홈 복음서 버튼 4개', pg.locator('.gospel').count()==4)
    pg.goto(B+'index.html#/read/42/3'); pg.wait_for_selector('.v')
    t=pg.locator('.v[data-v="16"]').inner_text()
    check('요3:16 본문', '하나님이 세상을 이처럼 사랑하사' in t, t[:30])
    check('요3장 36절', pg.locator('.v').count()==36)
    pg.goto(B+'index.html#/read/0/1'); pg.wait_for_selector('.v')
    check('창1장 31절(구약)', pg.locator('.v').count()==31)
    # 선택→하이라이트→북마크
    pg.click('.v[data-v="5"]'); pg.wait_for_selector('#actions:not([hidden])')
    pg.click('[data-hl="2"]'); check('하이라이트 적용', 'h2' in pg.locator('.v[data-v="5"]').get_attribute('class'))
    pg.click('#aBm'); pg.wait_for_timeout(200)
    check('북마크 별', pg.locator('.v[data-v="5"] .bm').count()==1)
    pg.screenshot(path='/tmp/shots/read.png')
    pg.reload(); pg.wait_for_selector('.v')
    check('새로고침 후 하이라이트 유지', 'h2' in pg.locator('.v[data-v="5"]').get_attribute('class'))
    pg.goto(B+'index.html#/drawer'); pg.wait_for_selector('h2')
    check('서랍에 북마크/하이라이트', '창세기 1장 5절' in pg.inner_text('main'))
    pg.screenshot(path='/tmp/shots/drawer.png')
    # 검색
    def search(q):
        pg.goto(B+'index.html#/search'); pg.wait_for_selector('#q'); pg.fill('#q',q); pg.click('#go'); pg.wait_for_timeout(500)
    search('요한복음 3장 16절 검색해줘'); check('검색→이동', pg.evaluate('location.hash')=='#/read/42/3/16', pg.evaluate('location.hash'))
    check('이동 후 16절 선택', pg.locator('.v.sel[data-v="16"]').count()==1)
    search('마 5'); check('약어 마 5', pg.evaluate('location.hash')=='#/read/39/5')
    search('창세기 1장 100절'); check('없는 절 토스트', '해당 구절은 없습니다' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    search('창세기 51장'); check('없는 장 토스트', '해당 구절은 없습니다' in pg.inner_text('#toast') and '50장' in pg.inner_text('#toast'))
    search('요한 3장 16절'); check('요한 모호 선택지', pg.locator('[data-id]').count()==4, str(pg.locator('[data-id]').count()))
    pg.screenshot(path='/tmp/shots/search.png')
    pg.click('[data-id="42"]'); pg.wait_for_timeout(500); check('모호 선택 후 이동', pg.evaluate('location.hash')=='#/read/42/3/16')

    # 처음 읽기 코스
    pg.goto(B+'index.html'); pg.wait_for_selector('.course')
    check('홈 코스 카드 2개', pg.locator('.course').count()==2)
    pg.click('text=1일차 시작하기 >> nth=0'); pg.wait_for_selector('#doneBtn')
    check('코스 1일차 = 요한복음 1장', pg.evaluate('location.hash').startswith('#/read/42/1?c=jn21-1'))
    check('핵심 구절 표시', pg.locator('.v.key[data-v="14"]').count()==1)
    pg.screenshot(path='/tmp/shots/course_day.png')
    pg.click('#doneBtn'); pg.wait_for_selector('.row.day')
    check('완료 후 코스 화면', pg.locator('.row.day.done').count()==1 and pg.locator('.row.day.now').count()==1)
    pg.screenshot(path='/tmp/shots/course_list.png')
    pg.goto(B+'index.html'); pg.wait_for_selector('.course')
    check('홈에 2일차 이어 읽기', '2일차 이어 읽기' in pg.inner_text('.course >> nth=0'))
    # 이미지 카드
    pg.goto(B+'index.html#/read/42/3'); pg.wait_for_selector('.v')
    pg.click('.v[data-v="16"]'); pg.click('#aCard'); pg.wait_for_selector('#cardCv'); pg.wait_for_timeout(400)
    dims=pg.evaluate("[document.querySelector('#cardCv').width, document.querySelector('#cardCv').toDataURL().length]")
    check('카드 캔버스 1080', dims[0]==1080 and dims[1]>20000, str(dims))
    pg.screenshot(path='/tmp/shots/card_modal.png')
    with pg.expect_download() as d: pg.click('#cSave')
    d.value.save_as('/tmp/shots/card_dawn.png'); check('카드 저장 파일', d.value.suggested_filename=='요한복음3장16절.png', d.value.suggested_filename)
    pg.click('[data-th="forest"]'); pg.wait_for_timeout(200)
    with pg.expect_download() as d: pg.click('#cSave')
    d.value.save_as('/tmp/shots/card_forest.png')
    pg.click('[data-x]'); check('카드 닫기', pg.locator('.modal').count()==0)
    # 긴 구절(에스더 8:9) 카드
    pg.goto(B+'index.html#/read/16/8'); pg.wait_for_selector('.v'); pg.click('.v[data-v="9"]'); pg.click('#aCard'); pg.wait_for_timeout(400)
    with pg.expect_download() as d: pg.click('#cSave')
    d.value.save_as('/tmp/shots/card_long.png'); pg.click('[data-x]')
    # 설정: 글씨 크기
    pg.goto(B+'index.html#/settings'); pg.wait_for_selector('#lg'); f0=pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--fs')")
    pg.click('#lg'); f1=pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--fs')"); check('글씨 크게', f0!=f1,f0+'->'+f1)
    pg.click('#dk'); check('다크모드', pg.evaluate("document.body.classList.contains('dark')"))
    pg.screenshot(path='/tmp/shots/settings_dark.png')
    # 서비스워커 + 오프라인
    pg.goto(B+'index.html'); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(2500)
    n=pg.evaluate("caches.keys().then(async ks=>{const c=await caches.open(ks[0]);return (await c.keys()).length})")
    check('캐시 파일 수(셸 19+책 66)', n>=85, str(n))
    ctx.set_offline(True)
    pg.goto(B+'index.html#/read/65/22'); pg.wait_for_selector('.v',timeout=8000)
    check('오프라인에서 요한계시록 22장', pg.locator('.v').count()==21)
    ctx.set_offline(False)
    # 설치 안내 화면: 환경별
    def inst(ua,name,sel,extra_check=None,vp=(390,800)):
        c=br.new_context(user_agent=ua,viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2); q=c.new_page()
        q.on('pageerror',lambda e: errs.append(name+':'+str(e)))
        q.goto(B+'install.html'); q.wait_for_timeout(500)
        vis=[i for i in ['done','inapp','android','androidManual','ios','iosOther','desktop'] if q.locator('#'+i).is_visible()]
        check(f'설치화면 {name}', sel==set(vis), str(vis))
        q.screenshot(path=f'/tmp/shots/install_{name}.png'); r=extra_check(q) if extra_check else None; c.close(); return r
    IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    AND='Mozilla/5.0 (Linux; Android 13; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
    inst(IOS,'ios_safari',{'ios'})
    inst(IOS.replace('Version/17.0 Mobile/15E148 Safari/604.1','Mobile/15E148 KAKAOTALK 10.4.0'),'ios_kakao',{'inapp'},lambda q: check('카카오 외부열기 링크', q.get_attribute('#openExt','href').startswith('kakaotalk://web/openExternal?url=http')))
    inst(AND+' KAKAOTALK/10.4.0','android_kakao',{'inapp'})
    inst(AND,'android',{'android','androidManual'})
    inst(IOS.replace('Version/17.0 Mobile/15E148 Safari/604.1','CriOS/120.0 Mobile/15E148 Safari/604.1'),'ios_chrome',{'ios','iosOther'})
    inst('Mozilla/5.0 (X11; Linux x86_64) Chrome/120','desktop',{'desktop'},vp=(900,800))
    # 공유 페이지
    pg.goto(B+'share.html'); pg.wait_for_selector('#base'); pg.fill('#base','https://mychurch.pages.dev'); pg.wait_for_timeout(300)
    check('공유 링크 생성', pg.inner_text('#target')=='https://mychurch.pages.dev/install.html', pg.inner_text('#target'))
    pg.screenshot(path='/tmp/shots/share.png')
    print('qr size',pg.evaluate("[document.querySelector('#qr').width,document.querySelector('#qr').offsetWidth]")); pg.screenshot(path='/tmp/shots/qr.png',clip={'x':0,'y':0,'width':390,'height':800})
    br.close()
print('JS 오류:',errs or '없음')
print('요약:',sum(1 for _,c in ok if c),'/',len(ok))
