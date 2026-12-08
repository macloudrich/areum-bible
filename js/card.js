// 이미지 카드: 1080x1080 캔버스에 구절을 그린다. 본문은 한 글자도 바꾸지 않는다.
export const THEMES = [
  { id: 'dawn', name: '새벽', bg: ['#f6d9b8', '#e9a6a1'], fg: '#3b2418', sub: '#6e4a3a' },
  { id: 'forest', name: '숲', bg: ['#2f5d50', '#1b3a32'], fg: '#fdf8ec', sub: '#cfe3d9' },
  { id: 'sky', name: '하늘', bg: ['#cfe6f7', '#8fb8de'], fg: '#14324d', sub: '#2f5677' },
  { id: 'paper', name: '종이', bg: ['#fbf6ea', '#efe4cc'], fg: '#2a2418', sub: '#7a6a4c' },
  { id: 'night', name: '밤', bg: ['#252a48', '#0f1226'], fg: '#f5efe0', sub: '#c7bfa6' },
];
const FONT = 'MaruBuri, "Noto Serif KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
const SANS = '"Pretendard Variable", Pretendard, "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

/** 띄어쓰기 기준으로 줄바꿈(단어가 한 줄보다 길면 글자 단위로 자름) */
export function wrap(ctx, text, maxW) {
  const lines = []; let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW) { cur = t; continue; }
    if (cur) lines.push(cur);
    if (ctx.measureText(w).width <= maxW) { cur = w; continue; }
    cur = '';
    for (const ch of w) { if (ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; } else cur += ch; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawCard(canvas, { text, ref, theme, appName, version = '', font = FONT, image = null, tone = 'light' }) {
  const S = 1080, P = 110; canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  let th = THEMES.find((t) => t.id === theme) || THEMES[0];
  if (image) {   // 그림 배경: 정사각형에 맞게 잘라 그리고, 글자가 잘 보이도록 막을 씌운다
    const r = Math.max(S / image.width, S / image.height), w = image.width * r, h = image.height * r;
    g.drawImage(image, (S - w) / 2, (S - h) / 2, w, h);
    const dark = tone === 'dark';
    g.fillStyle = dark ? 'rgba(10,8,20,0.36)' : 'rgba(255,250,240,0.4)'; g.fillRect(0, 0, S, S);
    th = dark ? { fg: '#ffffff', sub: '#f1e8da' } : { fg: '#1f1a14', sub: '#5b4f40' };
  } else {
    const grad = g.createLinearGradient(0, 0, S, S); grad.addColorStop(0, th.bg[0]); grad.addColorStop(1, th.bg[1]);
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
  }
  // 장식: 큰 따옴표
  g.fillStyle = th.sub; g.globalAlpha = 0.25; g.font = `bold 260px ${FONT}`; g.textBaseline = 'top'; g.fillText('“', P - 30, 40); g.globalAlpha = 1;
  // 본문: 영역에 맞게 글자 크기 자동 조절
  const areaH = S - 2 * P - 170; let size = 64, lines;
  for (; size >= 30; size -= 2) { g.font = `500 ${size}px ${font}`; lines = wrap(g, text, S - 2 * P); if (lines.length * size * 1.6 <= areaH) break; }
  const lh = size * 1.6, top = P + 40 + (areaH - lines.length * lh) / 2;
  g.fillStyle = th.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, S / 2, top + i * lh + lh / 2));
  // 출처
  g.fillStyle = th.sub; g.fillRect(S / 2 - 40, S - P - 120, 80, 3);
  g.font = `bold 44px ${SANS}`; g.fillStyle = th.fg; g.fillText(ref, S / 2, S - P - 70);
  g.font = `28px ${SANS}`; g.fillStyle = th.sub; g.fillText(`${version ? version + ' · ' : ''}${appName}`, S / 2, S - P - 15);
  return canvas;
}

export const toBlob = (canvas) => new Promise((r) => canvas.toBlob(r, 'image/png'));
