# 쉬운 해설 · 관련 구절 화면 테스트 (python3 -m http.server 8765 실행 상태에서)
from playwright.sync_api import sync_playwright
B = 'http://localhost:8765/'
errs = []; ok = []
def check(name, cond, extra=''):
    ok.append(bool(cond)); print('PASS' if cond else 'FAIL', name, extra)
with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2)
    pg = ctx.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # 장 목록에 해설 표시
    pg.goto(B + 'index.html#/books/42'); pg.wait_for_selector('.chap .nmark')
    check('요한복음 21장 모두 해설 표시', pg.locator('.chap.has-note').count() == 21)
    check('해설 안내 문구', pg.locator('.legend').is_visible())
    pg.screenshot(path='/tmp/shots/chap_notes.png')
    pg.goto(B + 'index.html#/books/1'); pg.wait_for_selector('.chap .nmark')
    check('출애굽기 해설 5장', pg.locator('.chap.has-note').count() == 5)
    # 읽기 화면: 해설 칩, 핵심 구절 점
    pg.goto(B + 'index.html#/read/42/3'); pg.wait_for_selector('#noteBtn')
    check('핵심 구절 표시(3·16·30)', pg.locator('.v.nk').count() == 3)
    pg.click('#noteBtn'); pg.wait_for_selector('.sheet.study .ntitle')
    check('해설 제목', '니고데모' in pg.inner_text('.ntitle'))
    check('핵심 구절 본문 함께', '하나님이 세상을 이처럼' in pg.inner_text('.nkeys'))
    check('참고용 안내', '참고용' in pg.inner_text('.ndisc'))
    pg.screenshot(path='/tmp/shots/note_sheet.png', full_page=False)
    pg.evaluate("document.querySelector('.nkey[data-go=\"16\"]').click()"); pg.wait_for_timeout(300)
    check('핵심 구절 누르면 시트 닫힘', pg.locator('.modal').count() == 0)
    check('해당 절 반짝임', 'flash' in pg.locator('.v[data-v="16"]').get_attribute('class'))
    # 절 선택 → 이 구절 해설
    pg.click('.v[data-v="16"]'); pg.wait_for_selector('#aExp')
    check('핵심 절은 "이 구절 해설"', '이 구절 해설' in pg.inner_text('#aExp'))
    pg.screenshot(path='/tmp/shots/actions_study.png')
    pg.click('#aExp'); pg.wait_for_selector('.nkey.on')
    check('해당 구절 강조', pg.get_attribute('.nkey.on', 'data-go') == '16')
    pg.click('.sheet [data-x].pri')
    # 관련 구절
    pg.click('#aXref'); pg.wait_for_selector('.xitem')
    n = pg.locator('.xitem').count()
    check('관련 구절 6개', n == 6, str(n))
    check('관련 구절 본문 표시', '로마서 5장 8절' in pg.inner_text('.xlist') and len(pg.inner_text('.xitem >> nth=0')) > 20)
    check('출처 표기', 'OpenBible.info' in pg.inner_text('.sheet'))
    pg.screenshot(path='/tmp/shots/xref_sheet.png')
    pg.click('.xitem >> nth=0'); pg.wait_for_timeout(500)
    check('관련 구절로 이동', pg.evaluate('location.hash') == '#/read/44/5/8', pg.evaluate('location.hash'))
    check('이동 후 시트 닫힘', pg.locator('.modal').count() == 0)
    # 해설 없는 장
    pg.goto(B + 'index.html#/read/2/1'); pg.wait_for_selector('.v')
    check('해설 없는 장엔 칩 없음', pg.locator('#noteBtn').count() == 0)
    pg.click('.v[data-v="1"]'); pg.wait_for_selector('#aXref')
    check('해설 없는 장엔 해설 버튼 없음', pg.locator('#aExp').count() == 0)
    # 설정 출처
    pg.goto(B + 'index.html#/settings'); pg.wait_for_timeout(400)
    check('설정에 출처', 'OpenBible.info' in pg.inner_text('main'))
    br.close()
print('JS 오류:', errs or '없음')
print('요약:', sum(ok), '/', len(ok))
