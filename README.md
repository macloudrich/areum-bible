# 아름성경 · Areum Bible (PWA)

초신자·장년층용 큰 글씨 성경 웹앱. 개역한글 전권(66권 1,189장 31,102절) 내장, 오프라인 동작, 로그인 없음.

## GitHub Pages 자동 배포
`main` 브랜치에 올리면 `.github/workflows/pages.yml` 이 테스트 후 자동 배포합니다.
처음 한 번만: 저장소 **Settings → Pages → Source 를 "GitHub Actions"** 로 바꿉니다.
주소: `https://<계정>.github.io/<저장소>/` · 설치 안내: 주소 뒤 `install.html` · QR 만들기: `share.html`

## 올려서 쓰기 (무료 호스팅 중 택1)
이 폴더 전체를 **HTTPS** 호스팅에 올리면 끝입니다(빌드 불필요).
- Cloudflare Pages / Netlify: "폴더 끌어다 놓기"(Direct upload)로 배포
- GitHub Pages: 저장소에 올리고 Pages 켜기
설치·마이크·서비스워커는 HTTPS(또는 localhost)에서만 동작합니다.

## 배포
1. 올린 주소 뒤에 `/share.html` 을 열고 주소 입력 → QR·링크·A4 포스터 생성
2. 사용자는 QR/링크 → `install.html`(기기별 큰 글씨 설치 안내) → 설치
   - 안드로이드 크롬: "지금 설치하기" 한 번 누르기
   - 아이폰: 사파리 "공유 → 홈 화면에 추가" 안내
   - 카카오톡 안에서 연 경우: "다른 브라우저로 열기" 버튼

## 배포 폴더만 따로 만들기
`bash scripts/build_dist.sh` → `dist/` 폴더를 Netlify·Cloudflare Pages 에 끌어다 놓기.

## 번역본 추가 (예: 개역개정, 대한성서공회 허락 후에만)
1. 대한성서공회와 사용 계약 → 본문 파일 받기
2. 저장소를 **비공개**로 전환(또는 본문을 별도 비공개 저장소에 보관). `data/nkrv/` 는 `.gitignore` 로 막혀 있음
3. `python3 scripts/build_version.py 받은파일.txt --id nkrv --name 개역개정 --attribution "성경전서 개역개정판 © 대한성서공회 …"`
   - 장·절 구성이 개역한글과 다르면 목록을 보여 주고 멈춤. 본문은 수정하지 않음
4. 배포(main 에 올리기) → 설정 화면 "성경 번역본"에서 선택 가능 (버전은 자동 기입)
5. 비공개 저장소는 무료 GitHub Pages 불가 → Cloudflare Pages 로 연결하거나 GitHub Pro

## 자동 업데이트 (배포하면 바로 반영)
- `main` 에 올리면 Actions 가 버전(날짜-커밋)을 `sw.js`·`js/config.js` 에 자동 기입해 배포 → **버전 숫자를 손으로 바꿀 필요 없음**
- 앱은 열 때·다시 화면에 띄울 때·30분마다 새 버전을 확인하고, 새 버전이면 바로 새로고침 ("새 버전으로 업데이트했어요")
- 낭독 중이거나 카드·설정 창이 열려 있으면 다음 화면 이동 때 새로고침
- 파일은 항상 서버 최신본 우선, 인터넷이 없을 때만 저장본 사용. 성경 본문·글꼴 저장본은 버전이 바뀌어도 유지
- 현재 버전: 설정 화면 맨 아래

## 수정 시 주의
- 본문 재생성: `python3 scripts/build_pwa_data.py <bible_1961_krv.json> --commit <해시>`
- 테스트: `node --test tests/parse.test.mjs tests/study.test.mjs`, `python3 tests/e2e.py`·`tests/drawer_e2e.py`·`tests/study_e2e.py`(로컬 서버 8765 필요)

## 쉬운 해설 · 관련 구절
- 쉬운 해설(100장): `scripts/notes/n1~n4.py`에 장별로 작성 → `python3 scripts/build_notes.py` → `data/notes.json`
  - 형식: `(책번호, 장, 제목, 요약, [(절, 풀이), ...], 적용)` · 책번호는 0=창세기 … 65=요한계시록
  - 빌드 시 절 번호, 그리고 큰따옴표 안 인용문이 개역한글 본문과 같은지 자동 검사(`...`로 생략 가능)
  - 초신자용 참고 해설(AI 작성). 공개 전 목회자 검토 권장
- 관련 구절: `python3 scripts/build_xref.py <cross_references db 폴더>` → `data/xref/<책>.json` (절마다 최대 6개, 추천 5표 이상)

## 본문·저작권
- 본문: 개역한글(1961). 저작재산권 소멸, 성명표시·동일성유지 의무 → 앱 설정에 "© 대한성서공회" 표기, 본문은 수정하지 않음.
- 출처: GitHub bluesaurel/Korean-Bible-1961-KRV (비공식). 공개 전 공식 본문과 대조 권장. 시편 표제는 포함되지 않음.
- 개역개정·새번역은 대한성서공회 라이선스 필요(미포함).
- QR 생성: Kazuhiko Arase QRCode (MIT) 포함.
- 관련 구절: OpenBible.info 교차참조 (CC BY) — scrollmapper/bible_databases 변환본 사용. 앱 설정·관련 구절 화면에 출처 표기.
