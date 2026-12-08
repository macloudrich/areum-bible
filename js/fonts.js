// 본문 글꼴 목록. 모두 상업적 무료(OFL 등) 웹폰트이며 처음 고를 때 내려받고 이후 오프라인 캐시로 동작한다.
export const FONTS = [
  { id: 'maruburi', name: '마루부리', desc: '부드러운 명조 · 네이버', family: 'MaruBuri', css: 'https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css' },
  { id: 'pretendard', name: '프리텐다드', desc: '깔끔한 고딕 · 가장 또렷함', family: '"Pretendard Variable", Pretendard', css: null },
  { id: 'gowunbatang', name: '고운바탕', desc: '따뜻한 바탕체', family: '"Gowun Batang"', css: 'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap' },
  { id: 'notoserif', name: '본명조', desc: '단정한 명조 · 책 느낌', family: '"Noto Serif KR"', css: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap' },
  { id: 'gowundodum', name: '고운돋움', desc: '둥글고 친근한 고딕', family: '"Gowun Dodum"', css: 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap' },
  { id: 'songmyung', name: '송명', desc: '옛 성경책 활자 느낌', family: '"Song Myung"', css: 'https://fonts.googleapis.com/css2?family=Song+Myung&display=swap' },
  { id: 'hahmlet', name: '함렛', desc: '현대적인 세리프 · 단단하고 또렷함', family: 'Hahmlet', css: 'https://fonts.googleapis.com/css2?family=Hahmlet:wght@400;600&display=swap' },
  { id: 'penscript', name: '나눔손글씨 펜', desc: '손으로 쓴 듯한 글씨 · 크게 보여요', family: '"Nanum Pen Script"', css: 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap', scale: 1.3 },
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
/** 글꼴마다 눈에 보이는 크기가 달라 보정한다 (손글씨는 작아 보여 키움) */
export const scaleOf = (id) => fontById(id).scale || 1;
