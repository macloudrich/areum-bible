// 저장소: localStorage 사용(막힌 환경에서는 메모리). 로그인 없이 기기에만 저장.
const mem = {};
function get(k, d) { try { const v = localStorage.getItem('bible.' + k); return v == null ? d : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } }
function set(k, v) { mem[k] = v; try { localStorage.setItem('bible.' + k, JSON.stringify(v)); } catch {} }

export const SIZES = [13, 15, 17, 19, 21, 23, 26, 30, 35, 40]; // 본문 글씨 크기 10단계(px), 기본 5단계(21px)
export const LINE = [1.65, 1.85, 2.1];               // 줄 간격: 좁게·보통·넓게
export const UI = [17, 19, 21];                      // 화면(메뉴) 글씨: 보통·크게·아주 크게
export const settings = {
  get: () => {
    const saved = get('settings', {});
    const s = { size: 4, theme: 'light', font: 'maruburi', lh: 1, ui: 0, rate: 0.9, pitch: 1, voice: '', ...saved, sv: 2 };
    if (saved.size != null && saved.sv !== 2) s.size = saved.size + 2;   // 7단계 → 10단계: 예전에 고른 크기 그대로 유지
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
  set(b, c, v, color, t) {
    const h = get('hl', {}), ht = get('hlt', {}), k = key(b, c, v);
    if (color) { h[k] = color; ht[k] = t || ht[k] || Date.now(); } else { delete h[k]; delete ht[k]; }
    set('hl', h); set('hlt', ht);
  },
  /** 목록: [{b,c,v,k(색),t(표시한 시각, 예전 기록은 0)}] */
  list: () => { const h = get('hl', {}), ht = get('hlt', {}); return Object.keys(h).map((x) => { const [b, c, v] = x.split(':').map(Number); return { b, c, v, k: h[x], t: ht[x] || 0 }; }); },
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
  remove(b, c, v) { set('bm', get('bm', []).filter((x) => !(x.b === b && x.c === c && x.v === v))); },
  restore(item) { const l = get('bm', []).filter((x) => !(x.b === item.b && x.c === item.c && x.v === item.v)); l.push(item); l.sort((p, q) => q.t - p.t); set('bm', l); },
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

// 읽기 기록: 날짜별 + 읽은 장 (배지·연속 읽기 계산용, 기기에만 저장)
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const readlog = {
  get: () => ({ days: [], chapters: {}, best: 0, flags: {}, earned: [], ...get('readlog', {}) }),
  mark(b, c) { const r = readlog.get(); const k = dayKey(); if (!r.days.includes(k)) r.days.push(k); r.days = r.days.slice(-400); r.chapters[`${b}:${c}`] = 1; r.best = Math.max(r.best, streakOf(r.days)); set('readlog', r); return r; },
  flag(name) { const r = readlog.get(); r.flags[name] = 1; set('readlog', r); },
  setEarned(list) { const r = readlog.get(); r.earned = list; set('readlog', r); },
};
export function streakOf(days) {
  const s = new Set(days); let n = 0; const d = new Date();
  if (!s.has(dayKey(d))) d.setDate(d.getDate() - 1);   // 오늘 아직 안 읽었으면 어제까지 이어진 기록
  while (s.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function weekCount(days) { const s = new Set(days); let n = 0; const d = new Date(); for (let i = 0; i < 7; i++) { if (s.has(dayKey(d))) n++; d.setDate(d.getDate() - 1); } return n; }
