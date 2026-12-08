import { hasPhoto, photoURL, photoCredit } from './photos.js';
// 유명한 성경 장면 일러스트 (직접 그린 SVG · 저작권 문제 없음 · 오프라인 동작)
// 인물 얼굴 대신 상징과 풍경으로 표현한다. 모든 그림은 400×250 기준, 화면에 맞게 잘라서(cover) 쓴다.

let seq = 0;
const lg = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
/** 부드러운 언덕: y 기준선, amp 높이, phase 위상, color 채우기 */
function hill(y, amp, phase, fill, w = 400, h = 250) {
  let d = `M0 ${h} L0 ${y}`;
  const n = 4, step = w / n;
  for (let i = 0; i < n; i++) {
    const x0 = i * step, x1 = x0 + step;
    const yy = y - amp * Math.sin((i + 1 + phase) * 1.7) * 0.9;
    d += ` Q${x0 + step / 2} ${yy - amp * 0.6} ${x1} ${yy}`;
  }
  return `<path d="${d} L${w} ${h} Z" fill="${fill}"/>`;
}
/** 결정적 의사 난수 (매번 같은 그림) */
function rnd(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
function stars(n, seed, maxY, color = '#fff') {
  const r = rnd(seed); let o = '';
  for (let i = 0; i < n; i++) { const x = r() * 400, y = r() * maxY, s = r() * 1.3 + 0.3; o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" fill="${color}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; }
  return o;
}
const rays = (cx, cy, n, len, color, op, spread = 180, start = 180) => {
  let o = '';
  for (let i = 0; i < n; i++) {
    const a = ((start + (spread / (n - 1)) * i) * Math.PI) / 180, b = a + 0.05;
    o += `<path d="M${cx} ${cy} L${(cx + Math.cos(a) * len).toFixed(1)} ${(cy + Math.sin(a) * len).toFixed(1)} L${(cx + Math.cos(b) * len).toFixed(1)} ${(cy + Math.sin(b) * len).toFixed(1)}Z" fill="${color}" opacity="${op}"/>`;
  }
  return o;
};
const sheep = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="9" ry="6" fill="#fbf8f0"/><circle cx="8" cy="-2" r="3.2" fill="#4a4036"/><rect x="-6" y="4" width="1.6" height="4" fill="#4a4036"/><rect x="4" y="4" width="1.6" height="4" fill="#4a4036"/></g>`;
const dove = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${fill}" d="M0 0c-14-18-38-26-62-22 18 6 30 16 36 28-20-4-38 2-50 14 22-4 40 0 54 10-4 8-4 18 2 26 4-10 12-16 22-18 10 6 24 6 34 0-8-2-14-8-16-16 16-2 30-10 38-22-14 4-28 2-38-4 10-8 24-12 38-10-14-8-30-8-42-2z"/></g>`;
const bird = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-10 0 Q-5 -6 0 0 Q5 -6 10 0" fill="none" stroke="${fill}" stroke-width="1.6" stroke-linecap="round"/>`;
const cross = (x, y, h, fill) => `<g fill="${fill}"><rect x="${x - h * 0.045}" y="${y}" width="${h * 0.09}" height="${h}"/><rect x="${x - h * 0.3}" y="${y + h * 0.22}" width="${h * 0.6}" height="${h * 0.085}"/></g>`;

/* ---------- 장면 ---------- */
// tone: 글자를 얹는 부분이 어두우면 'dark'(흰 글자), 밝으면 'light'(진한 글자). 실제 화면에서는 밝기를 측정해 다시 정한다.
export const SCENES = {
  creation: { name: '빛이 있으라', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#1b2350'], [0.45, '#6b4c8a'], [0.72, '#e98a6b'], [0.86, '#ffd48a']])}${rg(u + 'g', [[0, '#fff6d6'], [0.25, '#ffd98f', 0.9], [1, '#ffb070', 0]], 0.5, 0.68, 0.55)}${lg(u + 'w', [[0, '#3b4a7a'], [1, '#121a38']])}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/>${stars(40, 3, 90)}<rect width="400" height="250" fill="url(#${u}g)"/>
     ${rays(200, 172, 13, 260, '#fff3c8', 0.13)}<circle cx="200" cy="172" r="26" fill="#fff4cf"/>
     <rect y="172" width="400" height="78" fill="url(#${u}w)"/><path d="M150 180h100M165 192h70M180 206h40M190 222h20" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>` },
  noah: { name: '무지개 언약', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#a9c9e8'], [0.6, '#f3dcc8'], [1, '#f7e9d6']])}</defs><rect width="400" height="250" fill="url(#${u}s)"/>
     <g fill="none" stroke-width="7" opacity=".55">${['#e05a5a', '#f09a4a', '#f3d35b', '#7cc47a', '#5aa6e0', '#6c6fd0', '#a77ad6'].map((c, i) => `<path d="M40 210 A160 160 0 0 1 360 210" stroke="${c}" transform="translate(${i * 7} ${i * 7}) scale(${1 - i * 0.035})"/>`).join('')}</g>
     ${hill(205, 18, 0.2, '#9cc28a')}${hill(222, 14, 1.4, '#6f9f68')}
     <g transform="translate(250 178)"><path d="M0 14 L60 14 L52 26 L8 26 Z" fill="#6b4a33"/><rect x="16" y="2" width="28" height="12" fill="#8a6446"/><path d="M14 2 L30 -8 L46 2Z" fill="#5a3d29"/></g>${bird(120, 70, 1.4, '#ffffff')}` },
  stars: { name: '하늘의 별처럼', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#0c1230'], [0.7, '#2b2a5e'], [1, '#5a3f6e']])}${rg(u + 'm', [[0, '#c9c4ff', 0.35], [1, '#c9c4ff', 0]], 0.62, 0.3, 0.45)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}m)"/>${stars(150, 11, 200)}
     ${hill(215, 10, 0.5, '#2a2038')}${hill(232, 8, 2.1, '#1a1426')}<path d="M90 214 L112 186 L134 214Z" fill="#3a2c45"/><path d="M106 214 L112 200 L118 214Z" fill="#f1c27a" opacity=".8"/>` },
  redsea: { name: '홍해가 갈라지다', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#f7c58a'], [1, '#f6e3c5']])}${lg(u + 'a', [[0, '#1f5f8b'], [1, '#0d2f4f']], 0, 0, 1, 0)}${lg(u + 'b', [[0, '#0d2f4f'], [1, '#1f5f8b']], 0, 0, 1, 0)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/>
     <path d="M0 40 C60 30 120 60 170 110 L185 250 L0 250Z" fill="url(#${u}a)"/><path d="M400 40 C340 30 280 60 230 110 L215 250 L400 250Z" fill="url(#${u}b)"/>
     <path d="M170 110 L230 110 L260 250 L140 250Z" fill="#e8cf9e"/><path d="M0 48 C60 38 120 66 170 112" stroke="#d5f0ff" stroke-width="3" fill="none" opacity=".7"/><path d="M400 48 C340 38 280 66 230 112" stroke="#d5f0ff" stroke-width="3" fill="none" opacity=".7"/>
     ${rays(200, 0, 7, 140, '#fff8e0', 0.18, 60, 60)}` },
  sinai: { name: '시내산', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#2c2440'], [0.6, '#8a4a52'], [1, '#e7a06a']])}${rg(u + 'g', [[0, '#ffe6a8', 0.95], [1, '#ffcf80', 0]], 0.5, 0.28, 0.32)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}g)"/>
     <path d="M60 250 L200 70 L340 250Z" fill="#3b2a36"/><path d="M200 70 L250 135 L225 128 L210 145 L190 125 L165 140Z" fill="#5a4150"/>
     <ellipse cx="200" cy="72" rx="70" ry="16" fill="#fff1d0" opacity=".45"/>${hill(235, 8, 0.4, '#251a24')}` },
  pasture: { name: '푸른 초장', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#cfe6f2'], [0.7, '#f6ead2'], [1, '#f7e7c6']])}${rg(u + 'g', [[0, '#fff7da'], [1, '#fff7da', 0]], 0.75, 0.3, 0.35)}${lg(u + 'r', [[0, '#bfe0ee'], [1, '#8cc3da']])}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}g)"/><circle cx="300" cy="72" r="18" fill="#fff6d0"/>
     ${hill(150, 16, 0.1, '#b9d6a0')}${hill(178, 18, 1.1, '#93bf7c')}
     <path d="M-10 250 C80 210 150 230 210 200 C260 176 320 190 410 168 L410 186 C330 206 270 196 222 220 C160 248 90 236 30 250Z" fill="url(#${u}r)"/>
     ${hill(215, 12, 2.2, '#77a865')}${sheep(90, 205, 1.1)}${sheep(120, 214, 0.95)}${sheep(300, 200, 0.9)}` },
  eagle: { name: '독수리 날개 치며', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#3c6fa5'], [0.7, '#9cc3e4'], [1, '#e7d6c2']])}</defs><rect width="400" height="250" fill="url(#${u}s)"/>
     <path d="M0 250 L70 160 L120 205 L190 120 L260 200 L320 150 L400 220 L400 250Z" fill="#5d6f8a"/><path d="M0 250 L90 200 L170 235 L260 190 L340 230 L400 210 L400 250Z" fill="#3f4f68"/>
     <path transform="translate(200 78)" d="M0 0 C-30 -20 -70 -26 -110 -10 C-80 -10 -56 -2 -40 8 C-20 4 -8 6 0 12 C8 6 20 4 40 8 C56 -2 80 -10 110 -10 C70 -26 30 -20 0 0Z" fill="#1d2a3e"/>
     ${bird(80, 60, 1, '#fff')}${bird(320, 90, 0.8, '#fff')}` },
  nativity: { name: '베들레헴의 별', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#0b1433'], [0.75, '#243a6b'], [1, '#3e4e7d']])}${rg(u + 'g', [[0, '#fff6d8', 0.9], [1, '#fff6d8', 0]], 0.62, 0.2, 0.3)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/>${stars(90, 7, 160)}<rect width="400" height="250" fill="url(#${u}g)"/>
     <path d="M248 22 L252 46 L276 50 L252 54 L248 78 L244 54 L220 50 L244 46Z" fill="#fff7dc"/><path d="M248 54 L236 250 L262 250Z" fill="#fff3c4" opacity=".12"/>
     ${hill(212, 8, 0.6, '#1b2442')}<g fill="#141b33"><rect x="140" y="182" width="40" height="40"/><rect x="178" y="170" width="34" height="52"/><path d="M178 170 Q195 150 212 170Z"/><rect x="214" y="190" width="46" height="32"/><rect x="260" y="178" width="30" height="44"/></g>
     <rect x="190" y="196" width="8" height="10" fill="#ffd98a"/><rect x="228" y="202" width="7" height="8" fill="#ffd98a"/>${hill(236, 6, 1.6, '#0e1428')}` },
  mount: { name: '산 위의 가르침', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#f6d7a8'], [0.6, '#fbe9cf'], [1, '#f5ead8']])}</defs><rect width="400" height="250" fill="url(#${u}s)"/><circle cx="90" cy="70" r="22" fill="#fff3d4"/>
     <path d="M0 250 C80 150 180 120 260 140 C320 155 360 180 400 190 L400 250Z" fill="#c7d39a"/><path d="M0 250 C100 200 220 190 400 220 L400 250Z" fill="#a8bd78"/>
     <path d="M250 142 C230 170 260 200 220 250" stroke="#efe2c0" stroke-width="5" fill="none"/>
     ${[60, 95, 130, 330, 360].map((x, i) => `<g transform="translate(${x} ${226 + (i % 2) * 8})"><line y1="0" y2="16" stroke="#6d8b4e" stroke-width="2"/><circle cy="0" r="5" fill="${['#f4f0ff', '#f9d7e6', '#fff', '#f4f0ff', '#fde7b5'][i]}"/></g>`).join('')}
     ${bird(300, 60, 1.2, '#7a6a55')}${bird(330, 76, 0.9, '#7a6a55')}` },
  galilee: { name: '갈릴리 바다', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#5b6fa0'], [0.55, '#f0a77d'], [0.7, '#ffd9a0']])}${lg(u + 'w', [[0, '#e7b48b'], [0.2, '#5c7598'], [1, '#22324f']])}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><circle cx="270" cy="150" r="22" fill="#fff0c8"/>
     <path d="M0 152 C60 130 120 140 170 148 C230 130 300 136 400 146 L400 160 L0 160Z" fill="#6d6a86"/><rect y="158" width="400" height="92" fill="url(#${u}w)"/>
     <path d="M250 168h40M240 182h60M255 198h30" stroke="#ffe2b0" stroke-width="2.4" stroke-linecap="round" opacity=".65"/>
     <g transform="translate(110 192)"><path d="M0 0 L70 0 L60 14 L10 14Z" fill="#1b2232"/><line x1="34" y1="0" x2="34" y2="-46" stroke="#1b2232" stroke-width="2.5"/><path d="M36 -44 L36 -4 L62 -4Z" fill="#f4ead8"/></g>` },
  loaves: { name: '오병이어', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#f8e3c4'], [1, '#e9c79b']])}${rg(u + 'g', [[0, '#fff5e2'], [1, '#fff5e2', 0]], 0.5, 0.35, 0.5)}</defs><rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}g)"/>
     <ellipse cx="200" cy="200" rx="130" ry="30" fill="#b9874f"/><path d="M70 200 Q200 260 330 200 L322 214 Q200 270 78 214Z" fill="#8d6236"/>
     ${[[130, 178], [172, 168], [214, 170], [256, 180], [192, 186]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="24" ry="14" fill="#d79a52"/><path d="M${x - 12} ${y - 4}q12 -6 24 0" stroke="#f3c383" stroke-width="2" fill="none"/>`).join('')}
     ${[[150, 150, -8], [236, 146, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-26 0 C-14 -12 10 -12 18 0 C10 12 -14 12 -26 0Z" fill="#9fb3c4"/><path d="M18 0 L30 -9 L30 9Z" fill="#8ea3b5"/><circle cx="-16" cy="-2" r="1.6" fill="#33404d"/></g>`).join('')}` },
  vine: { name: '포도나무와 가지', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#e8f1d8'], [1, '#f6ecd4']])}</defs><rect width="400" height="250" fill="url(#${u}s)"/>
     <path d="M-10 60 C80 40 140 120 220 100 C300 80 330 30 410 40" stroke="#7a5a3a" stroke-width="6" fill="none" stroke-linecap="round"/>
     ${[[40, 52, -20], [100, 70, 30], [160, 104, -10], [250, 92, 20], [320, 56, -30], [370, 44, 10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y - 14}" rx="20" ry="12" transform="rotate(${r} ${x} ${y})" fill="#7fae5c"/>`).join('')}
     ${[[120, 84], [230, 104], [300, 72]].map(([x, y]) => { let g = ''; for (let r = 0; r < 5; r++) for (let c = 0; c <= 4 - r; c++) g += `<circle cx="${x - (4 - r) * 6 + c * 12}" cy="${y + 14 + r * 11}" r="6.5" fill="${r % 2 ? '#6b3f7a' : '#7d4c8e'}"/>`; return g; }).join('')}` },
  cross: { name: '십자가', tone: 'dark', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#2a1d3a'], [0.5, '#8a3d4e'], [0.85, '#f08a5a'], [1, '#ffc27a']])}${rg(u + 'g', [[0, '#ffe0a0', 0.9], [1, '#ffb070', 0]], 0.5, 0.78, 0.45)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}g)"/>
     <path d="M0 250 L0 220 C100 200 150 175 200 172 C250 175 300 200 400 220 L400 250Z" fill="#1e1420"/>${cross(200, 70, 104, '#1e1420')}${cross(120, 132, 62, '#2a1b2a')}${cross(280, 132, 62, '#2a1b2a')}` },
  tomb: { name: '빈 무덤', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#fbe6c6'], [0.6, '#fdf2df'], [1, '#f4e8d2']])}${rg(u + 'g', [[0, '#fffbe8'], [1, '#fff3c8', 0]], 0.4, 0.62, 0.4)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/>${rays(160, 168, 11, 220, '#fff1c2', 0.35, 150, 195)}
     <rect width="400" height="250" fill="url(#${u}g)"/><path d="M40 250 C60 150 120 110 200 108 C270 110 320 150 340 250Z" fill="#b8a48a"/><ellipse cx="160" cy="192" rx="32" ry="40" fill="#3e3128"/><ellipse cx="160" cy="200" rx="22" ry="28" fill="#fff4d0" opacity=".18"/>
     <circle cx="248" cy="206" r="36" fill="#9a8770"/><circle cx="248" cy="206" r="30" fill="none" stroke="#857258" stroke-width="2"/>
     ${hill(236, 6, 1.1, '#8fae74')}${[70, 96, 322, 350].map((x, i) => `<g transform="translate(${x} 232)"><line y1="0" y2="12" stroke="#5d7a46" stroke-width="2"/><circle r="5" fill="${['#fff', '#f7d6e0', '#fff', '#fde6a8'][i]}"/></g>`).join('')}` },
  pentecost: { name: '성령의 임하심', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#d4572f'], [0.5, '#f29a52'], [1, '#ffd58e']])}${rg(u + 'g', [[0, '#fff8e6'], [1, '#fff8e6', 0]], 0.5, 0.42, 0.4)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/>${rays(200, 110, 18, 300, '#fff3d6', 0.14, 360, 0)}<rect width="400" height="250" fill="url(#${u}g)"/>${dove(228, 112, 1.25, '#ffffff')}` },
  love: { name: '사랑은', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#f9d3d6'], [0.5, '#fbe3d6'], [1, '#fdf0e2']], 0, 0, 1, 1)}</defs><rect width="400" height="250" fill="url(#${u}s)"/>
     ${[[70, 60, 50, '#ffffff', 0.35], [330, 70, 70, '#f6b8c1', 0.35], [300, 200, 40, '#ffffff', 0.4], [90, 210, 60, '#f7c9b5', 0.4], [200, 120, 90, '#ffffff', 0.25]].map(([x, y, r, c, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`).join('')}
     <path d="M200 160 C150 120 150 80 180 74 C192 72 200 82 200 92 C200 82 208 72 220 74 C250 80 250 120 200 160Z" fill="none" stroke="#d9667a" stroke-width="3" opacity=".75"/>` },
  heaven: { name: '새 하늘과 새 땅', tone: 'light', draw: (u) =>
    `<defs>${lg(u + 's', [[0, '#fff8e8'], [0.6, '#fde8c2'], [1, '#e7f1ea']])}${lg(u + 'r', [[0, '#d8f1f7'], [1, '#8fd0e0']])}${rg(u + 'g', [[0, '#ffffff'], [1, '#fff3cf', 0]], 0.5, 0.25, 0.45)}</defs>
     <rect width="400" height="250" fill="url(#${u}s)"/><rect width="400" height="250" fill="url(#${u}g)"/>
     <g fill="#f2d79a" opacity=".85"><rect x="150" y="70" width="100" height="60"/><rect x="170" y="48" width="18" height="30"/><rect x="212" y="48" width="18" height="30"/><path d="M190 70 Q200 44 210 70Z"/></g>
     ${hill(150, 8, 0.3, '#bcd9a8')}<path d="M196 130 C190 170 160 200 120 250 L280 250 C240 200 210 170 204 130Z" fill="url(#${u}r)"/>
     ${[[90, 170], [130, 186], [280, 186], [320, 170]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-2" y="0" width="4" height="22" fill="#7a5a3a"/><circle cy="-4" r="16" fill="#6fa65e"/><circle cx="-6" cy="-6" r="2.4" fill="#f0a04a"/><circle cx="6" cy="0" r="2.4" fill="#f0a04a"/></g>`).join('')}` },
};

// 유명한 장 → 장면. [책 번호(0=창세기), 장]
const MAP = {
  creation: [[0, 1], [0, 2], [42, 1], [18, 19]],
  noah: [[0, 6], [0, 7], [0, 8], [0, 9]],
  stars: [[0, 12], [0, 15], [0, 22], [57, 11]],
  redsea: [[1, 14], [1, 15]],
  sinai: [[1, 19], [1, 20], [4, 5], [4, 6]],
  pasture: [[18, 23], [42, 10], [41, 15], [18, 100], [7, 2]],
  eagle: [[22, 40], [18, 121], [18, 91]],
  nativity: [[39, 1], [39, 2], [41, 1], [41, 2], [22, 9]],
  mount: [[39, 5], [39, 6], [39, 7], [41, 6], [18, 1]],
  galilee: [[39, 4], [39, 8], [40, 4], [41, 5], [42, 21], [31, 1], [31, 2]],
  loaves: [[39, 14], [40, 6], [41, 9], [42, 6]],
  vine: [[42, 15], [22, 5]],
  cross: [[39, 27], [40, 15], [41, 23], [42, 19], [22, 53], [18, 22]],
  tomb: [[39, 28], [40, 16], [41, 24], [42, 20], [45, 15]],
  pentecost: [[43, 2], [42, 14], [44, 8], [47, 5]],
  love: [[45, 13], [61, 4], [42, 3], [44, 5]],
  heaven: [[65, 21], [65, 22], [65, 7], [22, 65]],
};
const LOOKUP = new Map();
for (const [id, refs] of Object.entries(MAP)) for (const [b, c] of refs) LOOKUP.set(`${b}:${c}`, id);
export const sceneFor = (b, c) => LOOKUP.get(`${b}:${c}`) || null;
export const sceneChapters = () => [...LOOKUP.keys()].map((k) => k.split(':').map(Number));

/** 장면 SVG 문자열 */
export function sceneSVG(id, cls = 'scene-art') {
  const s = SCENES[id]; if (!s) return '';
  const u = `sc${++seq}_`;
  return `<svg class="${cls}" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${s.draw(u)}</svg>`;
}
export const sceneDataURL = (id) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sceneSVG(id).replace('class="scene-art" ', ''));

/* ---------- 글자색 자동: 그림의 실제 밝기를 재서 정한다 ---------- */
const toneCache = new Map();
/** region: 글자가 놓이는 부분 [x, y, w, h] (0~1 비율). 'dark' = 어두운 배경(흰 글자), 'light' = 밝은 배경(진한 글자) */
export function measureTone(id, region = [0, 0.4, 1, 0.6], src = null) {
  const key = (src ? 'p:' : '') + id + region.join(',');
  if (toneCache.has(key)) return Promise.resolve(toneCache.get(key));
  return new Promise((res) => {
    const img = new Image(); if (src) img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const W = 80, H = 50, c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
        const [x, y, w, h] = region, d = g.getImageData(Math.floor(x * W), Math.floor(y * H), Math.max(1, Math.floor(w * W)), Math.max(1, Math.floor(h * H))).data;
        let L = 0;
        for (let i = 0; i < d.length; i += 4) {
          const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
          L += 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]);
        }
        L /= d.length / 4;
                const tone = L >= 0.42 ? 'light' : 'dark'; // 중간 밝기는 흰 글자 + 그림자 막이 더 잘 읽힌다
        toneCache.set(key, tone); res(tone);
      } catch { res(SCENES[id].tone); }
    };
    img.onerror = () => res(SCENES[id].tone);
    img.src = src || sceneDataURL(id);
  });
}
/** 화면 안의 [data-scene] 요소에 그림을 넣고 글자색을 맞춘다 */
export function paintScenes(root = document) {
  root.querySelectorAll('[data-scene]:not([data-painted])').forEach((el) => {
    const id = el.dataset.scene; if (!SCENES[id]) return;
    el.dataset.painted = '1';
    el.classList.add('scene-host', SCENES[id].tone === 'dark' ? 'on-dark' : 'on-light');
    el.insertAdjacentHTML('afterbegin', sceneSVG(id));
    const region = (el.dataset.region || '0,0.4,1,0.6').split(',').map(Number);
    const apply = (t) => { el.classList.toggle('on-dark', t === 'dark'); el.classList.toggle('on-light', t !== 'dark'); el.dataset.tone = t; };
    measureTone(id, region).then((t) => { if (!el.dataset.photo) apply(t); });
    if (hasPhoto(id) && el.dataset.photo !== 'off') {   // 실제 사진: 불러오면 그림 위에 덮고 밝기를 다시 잰다
      const w = el.classList.contains('gospel') ? 400 : 1200, src = photoURL(id, w);
      const img = new Image(); img.className = 'scene-photo'; img.alt = ''; img.crossOrigin = 'anonymous'; img.decoding = 'async';
      img.onload = () => { el.insertBefore(img, el.children[1] || null); el.dataset.photo = '1'; el.classList.add('has-photo'); measureTone(id, region, src).then(apply);
        if (el.dataset.credit !== undefined && !el.querySelector('.credit')) el.insertAdjacentHTML('beforeend', `<small class="credit">${photoCredit(id)}</small>`); };
      img.onerror = () => {};   // 인터넷이 없으면 그림 그대로
      img.src = src;
    }
  });
}
