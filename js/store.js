// 저장소: localStorage 사용(막힌 환경에서는 메모리). 로그인 없이 기기에만 저장.
const mem = {};
function get(k, d) { try { const v = localStorage.getItem('bible.' + k); return v == null ? d : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } }
function set(k, v) { mem[k] = v; try { localStorage.setItem('bible.' + k, JSON.stringify(v)); } catch {} }

export const SIZES = [17, 19, 21, 23, 26, 30, 35]; // 본문 글씨 크기 7단계(px)
export const LINE = [1.65, 1.85, 2.1];               // 줄 간격: 좁게·보통·넓게
export const UI = [17, 19, 21];                      // 화면(메뉴) 글씨: 보통·크게·아주 크게
export const settings = {
  get: () => {
    const s = { size: 3, theme: 'light', font: 'maruburi', lh: 1, ui: 0, rate: 0.9, pitch: 1, voice: '', ...get('settings', {}) };
    if (s.dark === true && !get('settings', {}).theme) s.theme = 'dark'; // 이전 버전 설정 이어받기
    s.size = Math.min(Math.max(0, s.size), SIZES.length - 1);
    return s;
  },
  save: (s) => set('settings', s),
};
export const last = { get: () => get('last', null), save: (b, c) => set('last', { b, c }) };

const key = (b, c, v) => `${b}:${c}:${v}`;
export const highlights = {
  all: () => get('hl', {}),
  of: (b, c) => { const h = get('hl', {}); const o = {}; for (const k in h) { const [kb, kc, kv] = k.split(':'); if (+kb === b && +kc === c) o[+kv] = h[k]; } return o; },
  set(b, c, v, color) { const h = get('hl', {}); if (color) h[key(b, c, v)] = color; else delete h[key(b, c, v)]; set('hl', h); },
};
export const bookmarks = {
  all: () => get('bm', []),
  has: (b, c, v) => get('bm', []).some((x) => x.b === b && x.c === c && x.v === v),
  toggle(b, c, v) {
    let l = get('bm', []);
    if (l.some((x) => x.b === b && x.c === c && x.v === v)) l = l.filter((x) => !(x.b === b && x.c === c && x.v === v));
    else l.unshift({ b, c, v, t: Date.now() });
    set('bm', l); return l.some((x) => x.b === b && x.c === c && x.v === v);
  },
};
// 코스 진행: { [코스id]: { done: [일차...], at: 마지막 읽은 시각 } }
export const progress = {
  of: (id) => ({ done: [], ...(get('course', {})[id] || {}) }),
  mark(id, day, on = true) {
    const all = get('course', {}); const p = { done: [], ...(all[id] || {}) };
    p.done = on ? [...new Set([...p.done, day])].sort((a, b) => a - b) : p.done.filter((d) => d !== day);
    p.at = Date.now(); all[id] = p; set('course', all); return p;
  },
  reset(id) { const all = get('course', {}); delete all[id]; set('course', all); },
  nextDay: (id, total) => { const d = progress.of(id).done; for (let i = 1; i <= total; i++) if (!d.includes(i)) return i; return null; },
};
