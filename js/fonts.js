// 본문 글꼴 목록. 모두 상업적 무료(OFL 등) 웹폰트이며 처음 고를 때 내려받고 이후 오프라인 캐시로 동작한다.
export const FONTS = [
  { id: 'maruburi', name: '마루부리', desc: '부드러운 명조 · 네이버', family: 'MaruBuri', css: 'https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css' },
  { id: 'pretendard', name: '프리텐다드', desc: '깔끔한 고딕 · 가장 또렷함', family: '"Pretendard Variable", Pretendard', css: null },
  { id: 'gowunbatang', name: '고운바탕', desc: '따뜻한 바탕체', family: '"Gowun Batang"', css: 'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap' },
  { id: 'notoserif', name: '본명조', desc: '단정한 명조 · 책 느낌', family: '"Noto Serif KR"', css: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap' },
  { id: 'gowundodum', name: '고운돋움', desc: '둥글고 친근한 고딕', family: '"Gowun Dodum"', css: 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap' },
  { id: 'system', name: '기기 기본', desc: '휴대폰 기본 글꼴', family: 'system-ui', css: null },
];
const FALLBACK = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const fontById = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
export const stackOf = (id) => `${fontById(id).family}, ${FALLBACK}`;
const loaded = new Set();
/** 글꼴 CSS 를 필요할 때만 붙인다 */
export function ensureFont(id) {
  const f = fontById(id);
  if (!f.css || loaded.has(f.id)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = f.css; l.crossOrigin = 'anonymous';
  document.head.appendChild(l); loaded.add(f.id);
}
export function ensureAllFonts() { FONTS.forEach((f) => ensureFont(f.id)); }
