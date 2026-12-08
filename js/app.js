import { BOOKS, GOSPEL_IDS, refName, groupOf } from './books.js';
import { BADGES, evaluate, checkNew } from './badges.js';
import { parseRef } from './parse.js';
import { loadBook, loadIndex, verseCount, loadVersions, useVersion, currentVersion } from './data.js';
import { settings, SIZES, LINE, UI, last, highlights, bookmarks, progress, readlog, streakOf, weekCount } from './store.js';
import { FONTS, stackOf, ensureFont, ensureAllFonts, scaleOf } from './fonts.js';
import { ic } from './icons.js';
import { todayRef } from './votd.js';
import { SCENES, sceneFor, sceneSVG, sceneDataURL, paintScenes, measureTone } from './scenes.js';
import { hasPhoto, photoURL, PHOTO_LIST } from './photos.js';
import { COURSES, courseById } from './courses.js';
import { THEMES, drawCard, toBlob } from './card.js';
import { APP_NAME, APP_VERSION } from './config.js';
import * as tts from './tts.js';
import { loadNotes, noteOf, xrefOf } from './study.js';
import { listen, voiceSupported } from './voice.js';
import { env, canPromptInstall, promptInstall } from './install.js';

const $ = (s) => document.querySelector(s);
const view = $('#view'), title = $('#title'), actions = $('#actions');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let S = settings.get(), idx = null;

function applyTheme() {
  const r = document.documentElement, st = r.style;
  r.dataset.theme = S.theme; st.setProperty('--fs', Math.round(SIZES[S.size] * scaleOf(S.font)) + 'px'); st.setProperty('--lh', LINE[S.lh]);
  st.setProperty('--ui', UI[S.ui] + 'px'); st.setProperty('--read', stackOf(S.font)); ensureFont(S.font);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#f6f2ea';
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2800); }
function celebrate() { const n = checkNew(); if (n.length) setTimeout(() => toast(`배지를 받았어요 · ${n.map((b) => b.name).join(', ')}`), 700); }
const vName = () => (idx ? idx.version : '');
const setTitle = (t, extra = '') => { title.textContent = t; document.title = t + ' · 아름성경'; $('#hdr').innerHTML = extra; };

/* ---------- 라우터 ---------- */
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
async function render() {
  tts.stop(); actions.hidden = true; document.body.classList.remove('act', 'home'); closeSheet();
  const h = location.hash.replace(/^#/, '') || '/';
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  for (const [re, fn] of routes) { const m = h.match(re); if (m) { if (!h.startsWith('/read')) window.scrollTo(0, 0); await fn(...m.slice(1)); mark(h); document.body.classList.toggle('bt', !!view.querySelector('.rhead,.hello')); onScroll(); view.focus({ preventScroll: true }); return; } }
  location.hash = '#/';
}
function onScroll() { document.body.classList.toggle('scrolled', window.scrollY > 70); }
window.addEventListener('scroll', onScroll, { passive: true });
function mark(h) {
  const t = h === '/' ? 'home' : h.startsWith('/books') || h.startsWith('/read') ? 'books' : h.slice(1).split(/[/?]/)[0];
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.t === t));
}

/* ---------- 홈 ---------- */
const GOSPEL_SCENE = { 39: 'nativity', 40: 'galilee', 41: 'pasture', 42: 'creation' };
// 구약 바로가기: 처음 읽는 분께 많이 권하는 네 권
const OT_PICKS = [[0, 'creation', '창조와 믿음의 시작'], [1, 'redsea', '출애굽과 십계명'], [18, 'pasture', '기도와 찬양'], [19, 'mount', '삶의 지혜']];
const tile = (id, scene, sub) => `<a class="gospel" data-scene="${scene}" data-region="0.2,0.2,0.6,0.7" href="#/books/${id}"><span class="big">${BOOKS[id].abbr}</span><span>${BOOKS[id].name.replace('복음', '')}</span><small>${sub || BOOKS[id].chapters + '장'}</small></a>`;
function greet() { const h = new Date().getHours(); return h >= 5 && h < 11 ? '좋은 아침이에요' : h < 17 && h >= 11 ? '평안한 오후예요' : h >= 17 && h < 22 ? '고요한 저녁이에요' : '평안한 밤이에요'; }
route(/^\/$/, async () => {
  setTitle('아름성경'); document.body.classList.add('home');
  const l = last.get(), e = env(), now = new Date();
  const date = now.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
  const rl = readlog.get(), st = streakOf(rl.days), wk = weekCount(rl.days), nb = evaluate().length;
  let h = `<div class="hello"><p class="eyebrow">${esc(date)}</p><p class="display">${greet()}</p>
    <div class="pills"><a class="pill" href="#/drawer?tab=rec">${ic('flame')} ${st ? `${st}일 연속` : '오늘 시작해요'}</a><a class="pill" href="#/drawer?tab=rec">${ic('cal')} 이번 주 ${wk}일</a><a class="pill gold" href="#/drawer?tab=rec">${ic('award')} 배지 ${nb}</a></div></div>`;
  const heroScene = l ? sceneFor(l.b, l.c) || (BOOKS[l.b].testament === 'O' ? 'creation' : 'galilee') : 'creation';
  h += l ? `<a class="hero" data-scene="${heroScene}" data-region="0,0.45,0.75,0.55" href="#/read/${l.b}/${l.c}"><p class="eyebrow">이어 읽기</p><b>${esc(refName(l.b, l.c))}</b><span class="go">계속 읽기 ${ic('arrowR')}</span></a>`
         : `<a class="hero" data-scene="${heroScene}" data-region="0,0.45,0.75,0.55" href="#/read/42/1"><p class="eyebrow">처음이신가요?</p><b>요한복음 1장부터 시작해요</b><span class="go">읽기 시작 ${ic('arrowR')}</span></a>`;
  const [vb, vc, vv] = todayRef(now);
  h += `<div class="card votd" id="votd" data-scene="${sceneFor(vb, vc) || 'love'}" data-region="0,0.15,1,0.85" data-credit><p class="eyebrow">오늘의 말씀</p><blockquote>…</blockquote><div class="ref"></div></div>`;
  h += `<a class="searchbar" href="#/search">${ic('search')} 구절 찾기 · "요한복음 3장 16절"</a>`;
  h += `<h2 class="sec">${ic('heart')} 복음서 바로가기</h2><div class="tiles">${GOSPEL_IDS.map((id) => tile(id, GOSPEL_SCENE[id])).join('')}</div><a class="more" href="#/books?t=N">신약 27권 전체 보기 ›</a>`;
  h += `<h2 class="sec">${ic('scroll')} 구약 바로가기</h2><div class="tiles">${OT_PICKS.map(([id, sc]) => tile(id, sc)).join('')}</div><a class="more" href="#/books?t=O">구약 39권 전체 보기 ›</a>`;
  h += `<h2 class="sec">${ic('route')} 처음 읽기 코스</h2>` + COURSES.map(courseCard).join('');
  if (!e.standalone) h += `<div class="card banner"><div style="flex:1"><b>앱처럼 설치하기</b><p class="hint">홈 화면 아이콘 · 인터넷 없이도 읽기</p></div><a class="btn soft" href="install.html">${ic('download')} 설치</a></div>`;
  h += `<p class="foot">${idx ? esc(idx.attribution) : ''}</p>`;
  view.innerHTML = h; paintScenes(view);
  try { const d = await loadBook(vb); const box = $('#votd'); if (box) { box.querySelector('blockquote').textContent = d[vc - 1][vv - 1]; box.querySelector('.ref').innerHTML = `<a href="#/read/${vb}/${vc}/${vv}">${esc(refName(vb, vc, vv))} ${ic('arrowR')}</a>`; } } catch { $('#votd')?.remove(); }
});

function courseCard(c) {
  const p = progress.of(c.id), n = c.days.length, d = p.done.length, next = progress.nextDay(c.id, n);
  const pct = Math.round((d / n) * 100);
  const btn = next ? `<a class="btn pri block" href="${dayHref(c, next)}">${d ? `${next}일차 이어 읽기` : '1일차 시작하기'} · ${esc(c.days[next - 1][0])}</a>` : `<a class="btn block" href="#/course/${c.id}">🎉 완주했어요! 다시 보기</a>`;
  return `<div class="card course" style="--cc:${c.color}"><div class="ccover" data-scene="${c.scene}" data-region="0,0.4,0.8,0.6"><span class="badge">${esc(c.sub)}</span><b>${esc(c.title)}</b></div>
    <div class="pbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="hint" style="margin:8px 0 12px">${d} / ${n}일 읽음 · <a href="#/course/${c.id}">전체 일정 보기</a></p>${btn}</div>`;
}
const dayHref = (c, day) => `#/read/${c.book}/${day}?c=${c.id}-${day}`;

/* ---------- 코스 ---------- */
route(/^\/course\/(\w+)$/, (id) => {
  const c = courseById(id); if (!c) return (location.hash = '#/');
  setTitle(c.sub);
  const draw = () => {
    const p = progress.of(c.id), next = progress.nextDay(c.id, c.days.length);
    view.innerHTML = `<div class="rhead"><p class="eyebrow">${esc(c.sub)}</p><p class="display">${esc(c.title)}</p></div><p class="hint">${esc(c.intro)}</p>${courseCard(c)}
      <div class="list" style="margin-top:16px">${c.days.map(([t, kv], i) => { const day = i + 1, done = p.done.includes(day);
        return `<a class="row day${done ? ' done' : ''}${day === next ? ' now' : ''}" href="${dayHref(c, day)}"><span><b class="dn">${done ? '✓' : day}</b> ${esc(t)}<br><small>${BOOKS[c.book].abbr} ${day}장 · 핵심 ${day}:${kv}</small></span><small>${done ? '읽음' : day === next ? '오늘' : ''}</small></a>`; }).join('')}</div>
      ${p.done.length ? '<button class="btn block" id="reset" style="margin-top:16px">처음부터 다시 하기</button>' : ''}`;
    paintScenes(view);
    const r = $('#reset'); if (r) r.onclick = () => { if (confirm('진행 기록을 지울까요?')) { progress.reset(c.id); draw(); } };
  };
  draw();
});

/* ---------- 책 목록 / 장 격자 ---------- */
let testament = 'N';
route(/^\/books(?:\?t=([NO]))?$/, (t) => {
  if (t) testament = t;
  setTitle('성경');
  const list = (t) => BOOKS.filter((b) => b.testament === t);
  const draw = () => {
    const gos = testament === 'N' ? `<h2>복음서</h2><div class="tiles">${GOSPEL_IDS.map((id) => `<a class="gospel" data-scene="${GOSPEL_SCENE[id]}" data-region="0.2,0.2,0.6,0.7" href="#/books/${id}"><span class="big">${BOOKS[id].abbr}</span><span>${BOOKS[id].name.replace('복음', '')}</span></a>`).join('')}</div><h2>신약 27권</h2>` : '<h2>구약 39권</h2>';
    view.innerHTML = `<div class="seg"><button class="${testament === 'N' ? 'on' : ''}" data-t="N">신약</button><button class="${testament === 'O' ? 'on' : ''}" data-t="O">구약</button></div>${gos}<div class="list">${list(testament).map((b) => { const g = groupOf(b.id); return `<a class="row" href="#/books/${b.id}"><span class="bk"><span class="bicon" style="--gc:${g.color}">${ic(g.icon)}</span><span>${b.name}<small class="gtag">${g.name}</small></span></span><small>${b.chapters}장</small></a>`; }).join('')}</div>`;
    paintScenes(view);
    view.querySelectorAll('[data-t]').forEach((x) => (x.onclick = () => { testament = x.dataset.t; draw(); }));
  };
  draw();
});
route(/^\/books\/(\d+)$/, (id) => {
  const b = BOOKS[+id]; if (!b) return (location.hash = '#/books');
  setTitle(b.name); testament = b.testament;
  view.innerHTML = `<div class="rhead"><p class="eyebrow"><span class="tag" style="--gc:${groupOf(b.id).color}">${ic(groupOf(b.id).icon)} ${groupOf(b.id).name}</span> ${b.testament === 'O' ? '구약' : '신약'} · ${b.chapters}장</p><p class="display">${b.name}</p></div><p class="hint">읽을 장을 눌러 주세요</p><div class="grid g5">${Array.from({ length: b.chapters }, (_, i) => `<a class="btn chap${sceneFor(b.id, i + 1) ? ' has-scene' : ''}" href="#/read/${b.id}/${i + 1}" data-c="${i + 1}">${i + 1}</a>`).join('')}</div><p class="hint legend" hidden>${ic('bulb')} 표시가 있는 장은 쉬운 해설을 볼 수 있어요</p>`;
  loadNotes().then(() => { let n = 0; view.querySelectorAll('.chap[data-c]').forEach((a) => { if (noteOf(b.id, +a.dataset.c)) { a.classList.add('has-note'); a.insertAdjacentHTML('beforeend', `<i class="nmark">${ic('bulb')}</i>`); n++; } }); const lg = view.querySelector('.legend'); if (lg && n) lg.hidden = false; });
});

/* ---------- 읽기 ---------- */
route(/^\/read\/(\d+)\/(\d+)(?:\/(\d+))?(?:\?c=(\w+)-(\d+))?$/, async (bid, cid, vid, crs, cday) => {
  const b = +bid, c = +cid, bk = BOOKS[b];
  if (!bk || c < 1 || c > bk.chapters) return (location.hash = '#/books');
  setTitle(`${bk.name} ${c}장`, `<span class="badge">${esc(vName())}</span>`); last.save(b, c); readlog.mark(b, c); celebrate();
  view.innerHTML = '<p class="hint">불러오는 중…</p>';
  let data; try { [data] = await Promise.all([loadBook(b), loadNotes()]); } catch { view.innerHTML = '<div class="card">본문을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</div>'; return; }
  const texts = data[c - 1], hl = highlights.of(b, c);
  const prev = c > 1 ? `#/read/${b}/${c - 1}` : b > 0 ? `#/read/${b - 1}/${BOOKS[b - 1].chapters}` : null;
  const next = c < bk.chapters ? `#/read/${b}/${c + 1}` : b < 65 ? `#/read/${b + 1}/1` : null;
  const course = crs ? courseById(crs) : null, day = +cday;
  let ctop = '', cbot = '';
  if (course && day >= 1 && day <= course.days.length) {
    const [t, kv] = course.days[day - 1];
    ctop = `<div class="card coursebar" style="--cc:${course.color}"><small class="eyebrow">${esc(course.sub)} · ${day}일차</small><div><b>${esc(t)}</b></div><p class="hint" style="margin:6px 0 0">오늘의 핵심 구절: <a href="#" data-kv="${kv}">${c}장 ${kv}절</a> (노란색으로 표시했어요)</p></div>`;
    cbot = `<button class="btn pri block" id="doneBtn" style="min-height:64px;font-size:1.1rem;margin-top:18px">${progress.of(course.id).done.includes(day) ? '✓ 읽음으로 표시됨 · 코스로 돌아가기' : '✅ 오늘 읽기 완료'}</button>`;
  }
  const navh = `<div class="nav2">${prev ? `<a class="btn ghost" href="${prev}">${ic('arrowL')} 이전 장</a>` : ''}${next ? `<a class="btn pri" href="${next}">다음 장 ${ic('arrowR')}</a>` : ''}</div>`;
  const sc = sceneFor(b, c), note = noteOf(b, c), keyVs = new Set(note ? note.k.map((x) => x[0]) : []);
  view.innerHTML = `${sc ? `<div class="rhead rbanner" data-scene="${sc}" data-region="0,0.45,0.7,0.55" data-credit><p class="eyebrow">${esc(bk.name)} · ${esc(SCENES[sc].name)}</p><p class="display">${c}장</p></div>` : `<div class="rhead"><p class="eyebrow">${esc(bk.name)}</p><p class="display">${c}장</p></div>`}
    <div class="toolbar"><button class="chip on" id="readAll">${ic('play')} 듣기</button><a class="chip" href="#/books/${b}">${ic('list')} 장 목록</a><button class="chip" id="typeBtn">${ic('type')} 글꼴·크기</button>${note ? `<button class="chip note" id="noteBtn">${ic('bulb')} 쉬운 해설</button>` : ''}</div>${ctop}<div class="verses" id="vs">${texts.map((t, i) => vHtml(b, c, i + 1, t, hl[i + 1])).join('')}</div>${cbot}${course ? '' : navh}`;
  if (ctop) { const kv = course.days[day - 1][1]; $(`#vs [data-v="${kv}"]`)?.classList.add('key'); view.querySelector('[data-kv]').onclick = (e) => { e.preventDefault(); $(`#vs [data-v="${kv}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    $('#doneBtn').onclick = () => { const was = progress.of(course.id).done.includes(day); if (!was) { const p = progress.mark(course.id, day); toast(p.done.length === course.days.length ? '🎉 코스를 모두 마쳤어요!' : `${day}일차 완료! 잘하셨어요`); } location.hash = `#/course/${course.id}`; }; }
  paintScenes(view);
  let sel = null;
  const vs = $('#vs');
  keyVs.forEach((v) => vs.querySelector(`[data-v="${v}"]`)?.classList.add('nk'));
  const goVerse = (v) => { const el = vs.querySelector(`[data-v="${v}"]`); if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };
  if (note) $('#noteBtn').onclick = () => openNote(b, c, note, texts, null, goVerse);
  $('#typeBtn').onclick = () => openPrefsSheet();
  vs.onclick = (e) => { const el = e.target.closest('.v'); if (!el) return; select(+el.dataset.v); };
  function select(v) {
    sel = v; vs.querySelectorAll('.v').forEach((x) => x.classList.toggle('sel', +x.dataset.v === v));
    const bm = bookmarks.has(b, c, v);
    actions.hidden = false; document.body.classList.add('act');
    actions.innerHTML = `<div class="ref"><span>${esc(refName(b, c, v))}</span><button class="iconbtn" id="aClose" aria-label="닫기">${ic('x')}</button></div>
      <div class="colors"><button class="sw c1" data-hl="1" aria-label="노랑 표시"></button><button class="sw c2" data-hl="2" aria-label="초록 표시"></button><button class="sw c3" data-hl="3" aria-label="파랑 표시"></button><button class="sw x" data-hl="0" aria-label="표시 지우기">${ic('x')}</button></div>
      <div class="bar"><button class="btn" id="aBm">${ic('mark')}${bm ? '북마크 해제' : '북마크'}</button>
      <button class="btn" id="aTts">${ic('play')}여기부터 듣기</button>
      <button class="btn" id="aCard">${ic('image')}카드</button><button class="btn" id="aCp">${ic('copy')}복사</button></div>
      <div class="bar2"><button class="btn ghost" id="aXref">${ic('link')}관련 구절</button>${note ? `<button class="btn ghost" id="aExp">${ic('bulb')}${keyVs.has(v) ? '이 구절 해설' : '이 장 해설'}</button>` : ''}</div>`;
    actions.querySelectorAll('[data-hl]').forEach((x) => (x.onclick = () => { const k = +x.dataset.hl; highlights.set(b, c, sel, k ? k : null); const el = vs.querySelector(`[data-v="${sel}"]`); el.classList.remove('h1', 'h2', 'h3'); if (k) el.classList.add('h' + k); }));
    $('#aBm').onclick = () => { const on = bookmarks.toggle(b, c, sel); toast(on ? '북마크에 담았어요' : '북마크를 뺐어요'); refreshBm(); select(sel); };
    $('#aTts').onclick = () => readFrom(sel);
    $('#aCard').onclick = () => openCard(refName(b, c, sel), texts[sel - 1], sc);
    if (note) $('#aExp').onclick = () => openNote(b, c, note, texts, sel, goVerse);
    $('#aXref').onclick = () => openXref(b, c, sel, texts[sel - 1]);
    $('#aCp').onclick = async () => { const t = `${refName(b, c, sel)}\n${texts[sel - 1]}\n(${vName()})`; try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch { toast('이 환경에서는 복사할 수 없어요'); } };
    $('#aClose').onclick = () => { actions.hidden = true; document.body.classList.remove('act'); sel = null; vs.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); };
  }
  function refreshBm() { vs.querySelectorAll('.v').forEach((el) => { const has = bookmarks.has(b, c, +el.dataset.v); const m = el.querySelector('.bm'); if (has && !m) el.insertAdjacentHTML('beforeend', `<span class="bm">${ic('mark')}</span>`); if (!has && m) m.remove(); }); }
  function readFrom(start) {
    if (!tts.ttsSupported()) return toast('이 기기에서는 낭독을 지원하지 않아요.');
    readlog.flag('listen'); celebrate();
    const items = texts.map((t, i) => ({ v: i + 1, text: `${i + 1}절. ${t}` })).filter((x) => x.v >= start);
    const btn = $('#readAll'); btn.innerHTML = `${ic('stop')} 멈추기`; btn.dataset.on = '1';
    tts.speak(items, { rate: S.rate, pitch: S.pitch, voice: S.voice }, (it) => { vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); const el = vs.querySelector(`[data-v="${it.v}"]`); el.classList.add('speaking'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
      () => { vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); btn.innerHTML = `${ic('play')} 듣기`; btn.dataset.on = ''; });
  }
  $('#readAll').onclick = (e) => { if (e.currentTarget.dataset.on) { tts.stop(); e.currentTarget.innerHTML = `${ic('play')} 듣기`; e.currentTarget.dataset.on = ''; vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); } else readFrom(1); };
  if (vid) { const v = +vid; if (v >= 1 && v <= texts.length) { select(v); vs.querySelector(`[data-v="${v}"]`).scrollIntoView({ block: 'center' }); } }
  window.scrollTo(0, 0); if (vid) vs.querySelector(`[data-v="${vid}"]`)?.scrollIntoView({ block: 'center' });
});
/* ---------- 쉬운 해설 · 관련 구절 ---------- */
function openStudySheet(label, html) {
  closeSheet(); sheetEl = document.createElement('div'); sheetEl.className = 'modal'; sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-label', label);
  sheetEl.innerHTML = `<div class="sheet study">${html}</div>`;
  document.body.appendChild(sheetEl); document.body.classList.add('modal-open');
  sheetEl.onclick = (e) => { if (e.target === sheetEl || e.target.closest('[data-x]') || e.target.closest('a[href]')) closeSheet(); };
  return sheetEl;
}
function openNote(b, c, note, texts, focusV, goVerse) {
  const bk = BOOKS[b];
  const el = openStudySheet(`${bk.name} ${c}장 쉬운 해설`, `<div class="mh"><b>${ic('bulb')} 쉬운 해설</b><button class="iconbtn" data-x aria-label="닫기">${ic('x')}</button></div>
    <p class="eyebrow">${esc(bk.name)} ${c}장</p><h3 class="ntitle">${esc(note.t)}</h3>
    <p class="nsum">${esc(note.s)}</p>
    <h4 class="nh">핵심 구절</h4>
    <div class="nkeys">${note.k.map(([v, n]) => `<button class="nkey${v === focusV ? ' on' : ''}" data-go="${v}"><span class="nv">${v}절</span><span class="nt">${esc(texts[v - 1] || '')}</span><span class="nn">${esc(n)}</span></button>`).join('')}</div>
    <div class="napply"><b>${ic('heart')} 오늘의 적용</b><p>${esc(note.a)}</p></div>
    <p class="ndisc">참고용 해설이에요. AI(Claude)가 초신자를 위해 쉽게 정리했으며, 교회와 목회자의 가르침을 우선해 주세요.</p>
    <button class="btn pri block" data-x>본문으로 돌아가기</button>`);
  el.querySelectorAll('[data-go]').forEach((x) => (x.onclick = () => { closeSheet(); goVerse(+x.dataset.go); }));
  el.querySelector('.nkey.on')?.scrollIntoView({ block: 'center' });
}
async function openXref(b, c, v, text) {
  const ref = refName(b, c, v);
  const el = openStudySheet(`${ref} 관련 구절`, `<div class="mh"><b>${ic('link')} 관련 구절</b><button class="iconbtn" data-x aria-label="닫기">${ic('x')}</button></div>
    <p class="eyebrow">${esc(ref)}</p><p class="xsrc">${esc(text)}</p>
    <div class="xlist"><p class="hint">찾는 중…</p></div>
    <p class="ndisc">함께 읽으면 좋은 구절을 성경 독자들이 추천한 순서로 보여 드려요. 출처: OpenBible.info 교차참조 (CC BY)</p>`);
  const list = el.querySelector('.xlist');
  const refs = await xrefOf(b, c, v);
  if (!el.isConnected) return;
  if (refs === null) { list.innerHTML = '<p class="hint">인터넷에 연결되면 관련 구절을 불러올 수 있어요.</p>'; return; }
  if (!refs.length) { list.innerHTML = '<p class="hint">이 구절에는 아직 연결된 관련 구절이 없어요.</p>'; return; }
  const items = await Promise.all(refs.map(async ([rb, rc, rv, re]) => {
    let t = ''; try { const d = await loadBook(rb); t = d[rc - 1].slice(rv - 1, re).join(' '); } catch {}
    const name = `${refName(rb, rc, rv)}${re > rv ? `~${re}` : ''}`;
    return `<a class="xitem" href="#/read/${rb}/${rc}/${rv}"><b>${esc(name)}</b><span>${esc(t.length > 120 ? t.slice(0, 118) + '…' : t)}</span></a>`;
  }));
  if (el.isConnected) list.innerHTML = items.join('');
}
/* ---------- 이미지 카드 ---------- */
function openCard(ref, text, scene) {
  tts.stop(); readlog.flag('card'); celebrate();
  const themes = scene ? [{ id: 'scene', name: '그림', scene }, ...THEMES] : THEMES;
  let theme = scene ? 'scene' : S.cardTheme && S.cardTheme !== 'scene' ? S.cardTheme : 'dawn';
  let img = null, tone = scene ? SCENES[scene].tone : 'light';
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', '말씀 카드');
  m.innerHTML = `<div class="sheet"><div class="mh"><b>말씀 카드</b><button class="iconbtn" data-x aria-label="닫기">${ic('x')}</button></div>
    <canvas id="cardCv" aria-label="${esc(ref)} 말씀 카드 미리보기"></canvas>
    <div class="themes">${themes.map((t) => t.scene ? `<button class="th th-scene${t.id === theme ? ' on' : ''}" data-th="scene" aria-label="그림 배경">${sceneSVG(t.scene, 'th-art')}<span>그림</span></button>` : `<button class="th${t.id === theme ? ' on' : ''}" data-th="${t.id}" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]})" aria-label="${t.name}"><span style="color:${t.fg}">${t.name}</span></button>`).join('')}</div>
    <div class="grid g2"><button class="btn pri" id="cShare">${ic('share')} 보내기</button><button class="btn" id="cSave">${ic('download')} 사진 저장</button></div>
    <p class="hint" style="margin:8px 0 0">카톡·문자로 보내거나 사진으로 저장할 수 있어요.</p></div>`;
  document.body.appendChild(m); document.body.classList.add('modal-open');
  const cv = m.querySelector('#cardCv');
  const font = stackOf(S.font);
  const draw = () => drawCard(cv, { text, ref, theme, appName: APP_NAME, version: vName(), font, image: theme === 'scene' ? img : null, tone });
  if (scene) {
    const svg = new Image(); svg.onload = () => { if (!img || img === svg) { img = svg; draw(); } }; svg.src = sceneDataURL(scene); img = null;
    measureTone(scene, [0.1, 0.15, 0.8, 0.7]).then((t) => { if (!photoOk) { tone = t; draw(); } });
    let photoOk = false;
    if (hasPhoto(scene)) { const src = photoURL(scene, 1400), ph = new Image(); ph.crossOrigin = 'anonymous';
      ph.onload = () => { photoOk = true; img = ph; measureTone(scene, [0.1, 0.15, 0.8, 0.7], src).then((t) => { tone = t; draw(); }); draw(); }; ph.src = src; }
  }
  draw(); if (document.fonts) document.fonts.load(`500 60px ${font}`, text.slice(0, 20)).then(draw, () => {});
  const close = () => { m.remove(); document.body.classList.remove('modal-open'); };
  m.onclick = (e) => { if (e.target === m || e.target.closest('[data-x]')) close(); };
  m.querySelectorAll('[data-th]').forEach((x) => (x.onclick = () => { theme = x.dataset.th; if (theme !== 'scene') { S.cardTheme = theme; settings.save(S); } m.querySelectorAll('.th').forEach((y) => y.classList.toggle('on', y === x)); draw(); }));
  const fname = `${ref.replace(/\s+/g, '')}.png`;
  const blob = async () => { try { const b = await toBlob(cv); if (b) return b; } catch {} theme = 'dawn'; draw(); toast('이 기기에서는 그림 배경을 저장할 수 없어 기본 배경으로 바꿨어요'); return toBlob(cv); };
  const save = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('사진을 저장했어요'); };
  m.querySelector('#cSave').onclick = save;
  m.querySelector('#cShare').onclick = async () => {
    try {
      const file = new File([await blob()], fname, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: ref, text: `${ref} (${vName()})` }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    toast('이 기기에서는 바로 보내기가 안 돼요. 사진으로 저장할게요.'); save();
  };
}
function vHtml(b, c, v, t, h) { return `<div class="v${h ? ' h' + h : ''}" data-v="${v}"><sup>${v}</sup><span class="t">${esc(t)}</span>${bookmarks.has(b, c, v) ? `<span class="bm">${ic('mark')}</span>` : ''}</div>`; }

/* ---------- 구절 찾기 (글자/음성) ---------- */
route(/^\/search$/, () => {
  setTitle('구절 찾기');
  view.innerHTML = `<div class="rhead"><p class="display">어떤 구절을<br>찾으세요?</p></div>
    <input type="text" id="q" placeholder="예: 요한복음 3장 16절" autocomplete="off" enterkeyhint="search" style="margin-top:16px">
    <div class="chips" style="margin:12px 0">${['요3:16', '마 5', '시편 23편', '창세기 1장 1절'].map((x) => `<button class="chip" data-ex="${x}">${x}</button>`).join('')}</div>
    <div class="grid"><button class="btn pri block" id="go">${ic('search')} 찾기</button>${voiceSupported() ? `<button class="btn soft block" id="mic">${ic('mic')} 말로 찾기</button>` : '<p class="hint">이 브라우저는 음성 인식을 지원하지 않아 글자로만 찾을 수 있어요. (안드로이드 크롬에서 말로 찾기가 가능해요)</p>'}</div><div id="res"></div>`;
  const q = $('#q'), res = $('#res');
  const run = (text) => {
    const r = parseRef(text, verseCount); res.innerHTML = '';
    switch (r.status) {
      case 'ok': location.hash = `#/read/${r.book}/${r.ch}${r.vs ? '/' + r.vs : ''}`; break;
      case 'book': location.hash = `#/books/${r.book}`; break;
      case 'ambiguous': res.innerHTML = `<div class="card"><b>어느 책인가요?</b><div class="grid" style="margin-top:10px">${r.options.map((id) => `<button class="btn block" data-id="${id}">${BOOKS[id].name}</button>`).join('')}</div></div>`;
        res.querySelectorAll('[data-id]').forEach((x) => (x.onclick = () => run(BOOKS[+x.dataset.id].name + r.rest))); break;
      case 'empty': toast('찾을 구절을 입력해 주세요.'); break;
      case 'range': toast('한 구절씩 찾을 수 있어요. 예: 요한복음 3장 16절'); break;
      case 'nochapter': toast(`해당 구절은 없습니다. ${BOOKS[r.book].name}은 ${r.max}장까지 있어요.`); break;
      case 'noverse': toast(`해당 구절은 없습니다.${r.max ? ` ${r.ch}장은 ${r.max}절까지 있어요.` : ''}`); break;
      default: toast('해당 구절은 없습니다. 책 이름을 다시 확인해 주세요.');
    }
  };
  view.querySelectorAll('[data-ex]').forEach((x) => (x.onclick = () => { q.value = x.dataset.ex; run(q.value); }));
  $('#go').onclick = () => run(q.value); q.onkeydown = (e) => { if (e.key === 'Enter') run(q.value); };
  const mic = $('#mic');
  if (mic) mic.onclick = () => {
    mic.innerHTML = `${ic('mic')} 듣고 있어요… 말씀하세요`;
    listen((t) => { q.value = t; res.innerHTML = `<div class="card">이렇게 들었어요: <b>${esc(t)}</b><div class="nav2"><button class="btn pri" id="ok">맞아요, 열기</button><button class="btn" id="no">다시 말하기</button></div></div>`; $('#ok').onclick = () => run(t); $('#no').onclick = () => mic.click(); },
      (err) => toast(err === 'not-allowed' ? '마이크 사용을 허용해 주세요. 글자로도 찾을 수 있어요.' : '음성을 알아듣지 못했어요. 글자로 입력해 보세요.'),
      () => (mic.innerHTML = `${ic('mic')} 말로 찾기`));
  };
});

/* ---------- 내 서랍 ---------- */
const HL_NAME = ['', '노랑', '초록', '파랑'];
const DR = { tab: 'bm', sort: 'recent', color: 0, q: '', limit: 20, closed: new Set() };
function ago(t) {
  if (!t) return '';
  const s = (Date.now() - t) / 1000;
  if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  const d = new Date(t); return `${d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '. ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일`;
}
const order = (x) => x.b * 1e6 + x.c * 1e3 + x.v;
async function textOf(items) {   // 필요한 책만 불러와 본문을 채운다
  const need = [...new Set(items.map((x) => x.b))];
  const data = {}; await Promise.all(need.map(async (b) => { try { data[b] = await loadBook(b); } catch {} }));
  items.forEach((x) => { x.text = data[x.b]?.[x.c - 1]?.[x.v - 1] || ''; });
  return items;
}
route(/^\/drawer(?:\?tab=(bm|hl|rec))?$/, async (tab) => {
  setTitle('내 서랍'); if (tab) DR.tab = tab;
  const draw = async (keepScroll) => {
    const y = window.scrollY;
    const bmN = bookmarks.all().length, hlN = highlights.list().length;
    const cnt = (n) => `<i class="cnt${n ? '' : ' zero'}">${n > 999 ? '999+' : n}</i>`;
    const tabBtn = (id, icon, label, n) => `<button class="dtab${DR.tab === id ? ' on' : ''}" data-tab="${id}" aria-label="${label}${n != null ? ` ${n}개` : ''}"><span class="ti">${ic(icon)}${n != null ? cnt(n) : ''}</span><span class="tl">${label}</span></button>`;
    let h = `<div class="rhead"><p class="display">내 서랍</p></div>
      <div class="dbar"><div class="dtabs">${tabBtn('bm', 'mark', '북마크', bmN)}${tabBtn('hl', 'palette', '하이라이트', hlN)}${tabBtn('rec', 'award', '나의 기록', null)}</div>`;
    const barEnd = (tools) => `${tools}</div>`;
    if (DR.tab === 'rec') { view.innerHTML = h + barEnd('') + recordHTML(); bindTabs(); return; }
    // 목록 만들기
    let items = DR.tab === 'bm' ? bookmarks.all().map((x) => ({ ...x })) : highlights.list();
    const total = items.length;
    if (DR.tab === 'hl' && DR.color) items = items.filter((x) => x.k === DR.color);
    items.sort(DR.sort === 'bible' ? (p, q) => order(p) - order(q) : (p, q) => q.t - p.t || order(p) - order(q));
    if (DR.q.trim()) { await textOf(items); const q = DR.q.trim().replace(/\s+/g, ''); items = items.filter((x) => (refName(x.b, x.c, x.v) + x.text).replace(/\s+/g, '').includes(q)); }
    const shown = items.slice(0, DR.limit); await textOf(shown);
    h += barEnd(`<div class="dfilter${DR.tab === 'hl' ? '' : ' solo'}">
        <div class="dsort" role="group" aria-label="정렬"><button class="${DR.sort === 'recent' ? 'on' : ''}" data-sort="recent">${ic('cal')}최근순</button><button class="${DR.sort === 'bible' ? 'on' : ''}" data-sort="bible">${ic('book')}성경순</button></div>
        ${DR.tab === 'hl' ? `<div class="dcolors" role="group" aria-label="색 거르기">${[0, 1, 2, 3].map((k) => `<button class="sw${k ? ' d' + k : ' all'}${DR.color === k ? ' on' : ''}" data-color="${k}" aria-label="${k ? HL_NAME[k] : '전체'}" aria-pressed="${DR.color === k}">${k ? '' : '전체'}</button>`).join('')}</div>` : ''}
      </div>`);
    h += `<div class="dsearch">${ic('search')}<input type="text" id="dq" placeholder="담은 말씀에서 찾기 (예: 사랑)" value="${esc(DR.q)}" enterkeyhint="search">${DR.q ? `<button class="dclear" aria-label="지우기">${ic('x')}</button>` : ''}</div>`;
    if (DR.tab === 'hl' && DR.color) h += `<p class="dnote"><i class="dot d${DR.color}"></i>${HL_NAME[DR.color]} 표시만 보는 중 · ${items.length}개</p>`;
    if (!total) h += `<div class="empty">${ic(DR.tab === 'bm' ? 'mark' : 'palette')}<p>${DR.tab === 'bm' ? '아직 담은 북마크가 없어요.<br>읽다가 절을 누르고 <b>북마크</b>를 눌러 보세요.' : '아직 표시한 말씀이 없어요.<br>읽다가 절을 누르고 <b>색깔 동그라미</b>를 눌러 보세요.'}</p><a class="btn soft" href="#/books">성경 읽으러 가기</a></div>`;
    else if (!items.length) h += `<div class="empty">${ic('search')}<p>조건에 맞는 말씀이 없어요.</p></div>`;
    else if (DR.sort === 'bible') {
      const groups = []; shown.forEach((x) => { const g = groups.at(-1); if (g && g.b === x.b) g.list.push(x); else groups.push({ b: x.b, list: [x] }); });
      const cnt = {}; items.forEach((x) => (cnt[x.b] = (cnt[x.b] || 0) + 1));
      h += groups.map((g) => { const closed = DR.closed.has(g.b); return `<div class="dgroup"><button class="dghead" data-group="${g.b}" aria-expanded="${!closed}"><span>${esc(BOOKS[g.b].name)} <span class="badge">${cnt[g.b]}</span></span>${ic(closed ? 'chevR' : 'chevD')}</button>${closed ? '' : `<div class="dlist">${g.list.map(itemHTML).join('')}</div>`}</div>`; }).join('');
    } else h += `<div class="dlist">${shown.map(itemHTML).join('')}</div>`;
    if (items.length > shown.length) h += `<button class="btn block ghost" id="more" style="margin-top:14px">${Math.min(20, items.length - shown.length)}개 더 보기 <small>(${shown.length} / ${items.length})</small></button>`;
    h += `<p class="foot">이 기록은 이 기기에만 저장돼요.</p>`;
    view.innerHTML = h; bindTabs();
    if (keepScroll) window.scrollTo(0, y);
    const dq = $('#dq'); let tmr;
    const clr = view.querySelector('.dclear'); if (clr) clr.onclick = () => { DR.q = ''; draw(true); };
    dq.oninput = () => { clearTimeout(tmr); tmr = setTimeout(async () => { DR.q = dq.value; DR.limit = 20; await draw(true); const n = $('#dq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 350); };
    view.querySelectorAll('[data-sort]').forEach((x) => (x.onclick = () => { DR.sort = x.dataset.sort; DR.limit = 20; draw(true); }));
    view.querySelectorAll('[data-color]').forEach((x) => (x.onclick = () => { DR.color = +x.dataset.color; DR.limit = 20; draw(true); }));
    view.querySelectorAll('[data-group]').forEach((x) => (x.onclick = () => { const b = +x.dataset.group; DR.closed.has(b) ? DR.closed.delete(b) : DR.closed.add(b); draw(true); }));
    const more = $('#more'); if (more) more.onclick = () => { DR.limit += 20; draw(true); };
    view.querySelectorAll('[data-more]').forEach((x) => (x.onclick = (e) => { e.preventDefault(); const [b, c, v] = x.dataset.more.split(':').map(Number); itemMenu(items.find((i) => i.b === b && i.c === c && i.v === v), draw); }));
  };
  function itemHTML(x) {
    return `<div class="ditem${x.k ? ' hk' + x.k : ''}"><a class="dmain" href="#/read/${x.b}/${x.c}/${x.v}">
      <div class="dref"><b>${esc(refName(x.b, x.c, x.v))}</b>${x.k ? `<span class="badge">${HL_NAME[x.k]}</span>` : ''}<small>${ago(x.t)}</small></div>
      <p class="dtext">${esc(x.text || '')}</p></a><button class="iconbtn dmore" data-more="${x.b}:${x.c}:${x.v}" aria-label="${esc(refName(x.b, x.c, x.v))} 더보기">⋯</button></div>`;
  }
  function bindTabs() { view.querySelectorAll('[data-tab]').forEach((x) => (x.onclick = () => { DR.tab = x.dataset.tab; DR.limit = 20; DR.q = ''; draw(); })); }
  await draw();
});
function recordHTML() {
  const rl = readlog.get(), got = new Set(evaluate());
  const badgeHTML = BADGES.map((x) => `<div class="badge-card${got.has(x.id) ? ' got' : ''}" title="${esc(x.desc)}"><span class="medal">${ic(got.has(x.id) ? x.icon : 'lock')}</span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small></div>`).join('');
  return `<div class="stats"><div><b>${Object.keys(rl.chapters).length}</b><small>읽은 장</small></div><div><b>${streakOf(rl.days)}</b><small>연속 일수</small></div><div><b>${Math.max(rl.best, streakOf(rl.days))}</b><small>최고 연속</small></div><div><b>${got.size}</b><small>배지</small></div></div>
    <h2 class="sec">${ic('award')} 나의 배지 <span class="badge">${got.size} / ${BADGES.length}</span></h2><div class="badges">${badgeHTML}</div>
    <p class="foot">이 기록은 이 기기에만 저장돼요.</p>`;
}
/** 항목 메뉴: 읽기 · 카드 · 복사 · 지우기(되돌리기 가능) */
function itemMenu(x, redraw) {
  if (!x) return;
  const ref = refName(x.b, x.c, x.v), isHl = !!x.k;
  closeSheet(); sheetEl = document.createElement('div'); sheetEl.className = 'modal'; sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-label', ref);
  sheetEl.innerHTML = `<div class="sheet"><div class="mh"><b>${esc(ref)}</b><button class="iconbtn" data-x aria-label="닫기">${ic('x')}</button></div>
    <p class="dtext full">${esc(x.text || '')}</p>
    <div class="menu"><a class="btn block" href="#/read/${x.b}/${x.c}/${x.v}">${ic('book')} 이 말씀 읽으러 가기</a>
    <button class="btn block" id="mCard">${ic('image')} 말씀 카드 만들기</button><button class="btn block" id="mCopy">${ic('copy')} 복사하기</button>
    <button class="btn block danger" id="mDel">${ic('x')} ${isHl ? '하이라이트 지우기' : '북마크에서 빼기'}</button></div></div>`;
  document.body.appendChild(sheetEl); document.body.classList.add('modal-open');
  sheetEl.onclick = (e) => { if (e.target === sheetEl || e.target.closest('[data-x]') || e.target.closest('a')) closeSheet(); };
  $('#mCard').onclick = () => { closeSheet(); openCard(ref, x.text, sceneFor(x.b, x.c)); };
  $('#mCopy').onclick = async () => { try { await navigator.clipboard.writeText(`${ref}\n${x.text}\n(${vName()})`); toast('복사했어요'); } catch { toast('이 환경에서는 복사할 수 없어요'); } closeSheet(); };
  $('#mDel').onclick = () => {
    closeSheet();
    if (isHl) highlights.set(x.b, x.c, x.v, null); else bookmarks.remove(x.b, x.c, x.v);
    redraw(true);
    undoBar(`${ref} ${isHl ? '하이라이트를 지웠어요' : '북마크를 뺐어요'}`, () => { if (isHl) highlights.set(x.b, x.c, x.v, x.k, x.t); else bookmarks.restore({ b: x.b, c: x.c, v: x.v, t: x.t }); redraw(true); });
  };
}
function undoBar(msg, undo) {
  document.querySelector('.undo')?.remove();
  const el = document.createElement('div'); el.className = 'undo'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span><button>되돌리기</button>`; document.body.appendChild(el);
  const t = setTimeout(() => el.remove(), 6000);
  el.querySelector('button').onclick = () => { clearTimeout(t); el.remove(); undo(); toast('되돌렸어요'); };
}

/* ---------- 읽기 설정 (설정 화면 + 읽기 화면 시트 공용) ---------- */
function prefsHTML() {
  return `<div class="pv-wrap"><div class="preview" id="pv"><small class="pv-label">미리보기</small><sup>1</sup>여호와는 나의 목자시니 내가 부족함이 없으리로다</div>
    <h2 class="sec">${ic('type')} 글꼴</h2><div class="fontlist">${FONTS.map((f) => `<button class="fontopt${f.id === S.font ? ' on' : ''}" data-font="${f.id}"><span><span class="nm" style="font-family:${esc(stackOf(f.id))};font-size:${(1.25 * (f.scale || 1)).toFixed(2)}rem">${esc(f.name)} 가나다 Aa</span><small>${esc(f.desc)}</small></span>${f.id === S.font ? ic('check') : ''}</button>`).join('')}</div>
    <div class="card"><div class="setrow"><b>글자 크기</b><div class="stepper"><button class="iconbtn" id="sm" aria-label="작게">가-</button><output>${S.size + 1} / ${SIZES.length}</output><button class="iconbtn" id="lg" aria-label="크게">가+</button></div></div>
    <div class="setrow"><b>줄 간격</b><div class="chips">${['좁게', '보통', '넓게'].map((t, i) => `<button class="chip${S.lh === i ? ' on' : ''}" data-lh="${i}">${t}</button>`).join('')}</div></div></div>
    </div>
    <h2 class="sec">${ic('palette')} 화면 색</h2><div class="themes3">${[['light', '밝게', '#fffdf9', '#1e1b16'], ['paper', '종이', '#f3e9d4', '#33281a'], ['dark', '어둡게', '#1c1a17', '#efe8db']].map(([id, n, bg, fg]) => `<button data-theme-set="${id}" class="${S.theme === id ? 'on' : ''}" style="background:${bg};color:${fg}">${n}</button>`).join('')}</div>`;
}
function bindPrefs(root, redraw) {
  const save = () => { settings.save(S); applyTheme(); redraw(); };
  root.querySelectorAll('[data-font]').forEach((x) => (x.onclick = () => { S.font = x.dataset.font; save(); }));
  root.querySelector('#sm').onclick = () => { S.size = Math.max(0, S.size - 1); save(); };
  root.querySelector('#lg').onclick = () => { S.size = Math.min(SIZES.length - 1, S.size + 1); save(); };
  root.querySelectorAll('[data-lh]').forEach((x) => (x.onclick = () => { S.lh = +x.dataset.lh; save(); }));
  root.querySelectorAll('[data-theme-set]').forEach((x) => (x.onclick = () => { S.theme = x.dataset.themeSet; save(); }));
}
let sheetEl = null;
function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; document.body.classList.remove('modal-open'); } }
function openPrefsSheet() {
  ensureAllFonts(); closeSheet();
  sheetEl = document.createElement('div'); sheetEl.className = 'modal'; sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-label', '글꼴과 크기');
  document.body.appendChild(sheetEl); document.body.classList.add('modal-open');
  const draw = () => { const y = sheetEl.querySelector('.sheet')?.scrollTop || 0; sheetEl.innerHTML = `<div class="sheet"><div class="mh"><b>글꼴 · 크기</b><button class="iconbtn" data-x aria-label="닫기">${ic('x')}</button></div>${prefsHTML()}<button class="btn pri block" data-x style="margin-top:16px">완료</button></div>`; sheetEl.querySelector('.sheet').scrollTop = y; bindPrefs(sheetEl, draw); };
  sheetEl.onclick = (e) => { if (e.target === sheetEl || e.target.closest('[data-x]')) closeSheet(); };
  draw();
}

/* ---------- 듣기 목소리 ---------- */
const GENDER = { m: '남성', f: '여성', '': '' };
async function drawVoices() {
  const box = $('#voices'); if (!box) return;
  if (!tts.ttsSupported()) { box.innerHTML = '<p class="hint">이 브라우저는 듣기 기능을 지원하지 않아요.</p>'; return; }
  const list = await tts.koVoices(); if (!$('#voices')) return;
  const cur = list.some((v) => v.voiceURI === S.voice) ? S.voice : '';
  const opt = (uri, name, sub, g) => `<div class="fontopt voice${uri === cur ? ' on' : ''}" data-voice="${esc(uri)}" role="button" tabindex="0">
      <span><span class="nm" style="font-size:1.05rem">${esc(name)} ${g ? `<span class="badge">${GENDER[g]}</span>` : ''}</span><small>${esc(sub)}</small></span>
      <button class="iconbtn" data-try="${esc(uri)}" aria-label="${esc(name)} 들어보기">${ic('play')}</button></div>`;
  const clean = (n) => n.replace(/^(Microsoft|Google)\s*/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/ - Korean.*$/i, '').replace(/\s*Online\b/i, '').trim() || n;
  let h = `<div class="fontlist">${opt('', '기기 기본 목소리', '휴대폰에 설정된 기본 음성', '')}${list.map((v) => opt(v.voiceURI, clean(v.name), v.localService ? '기기에 설치됨 · 인터넷 없이 가능' : '온라인 음성 · 인터넷 필요', tts.genderOf(v))).join('')}</div>`;
  const hasM = list.some((v) => tts.genderOf(v) === 'm');
  if (list.length <= 1 || !hasM) h += `<div class="card" style="margin-top:12px"><b>${list.length <= 1 ? '이 기기에는 목소리가 하나뿐이에요' : '남성 목소리가 보이지 않나요?'}</b>
      <p class="hint" style="margin-bottom:0">휴대폰 설정에서 한국어 음성을 더 내려받으면 여기에 나타나요. (메뉴 이름은 기기마다 조금 달라요)<br>
      · <b>아이폰</b>: 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성 → 한국어<br>
      · <b>안드로이드</b>: 설정 → 접근성(또는 일반) → 텍스트 음성 변환 → 기본 엔진의 설정 → 음성 설치 → 한국어<br>
      · <b>윈도우 PC</b>: 엣지 브라우저에서 열면 남성(InJoon)·여성(SunHi) 목소리를 고를 수 있어요<br>
      안드로이드 크롬은 목록 대신 휴대폰에서 고른 기본 음성으로 읽어요. "목소리 높낮이 낮게"를 고르면 더 낮고 굵은 목소리가 돼요.</p></div>`;
  box.innerHTML = h;
  box.querySelectorAll('[data-voice]').forEach((x) => (x.onclick = (e) => { if (e.target.closest('[data-try]')) return; S.voice = x.dataset.voice; settings.save(S); drawVoices(); tts.sample(S.voice, S.rate, S.pitch); }));
  box.querySelectorAll('[data-try]').forEach((x) => (x.onclick = () => tts.sample(x.dataset.try, S.rate, S.pitch)));
}

/* ---------- 설정 ---------- */
route(/^\/settings$/, async () => {
  setTitle('설정'); const vers = await loadVersions(); ensureAllFonts();
  const draw = () => {
    const y = window.scrollY;
    view.innerHTML = `<div class="rhead"><p class="display">설정</p></div>
      <h2 class="sec" style="margin-top:20px">${ic('type')} 읽기 화면</h2>${prefsHTML()}
      <h2 class="sec">${ic('info')} 메뉴 글씨 크기</h2><div class="chips">${['보통', '크게', '아주 크게'].map((t, i) => `<button class="chip${S.ui === i ? ' on' : ''}" data-ui="${i}">${t}</button>`).join('')}</div>
      <h2 class="sec">${ic('volume')} 듣기 목소리</h2><div id="voices"><p class="hint">목소리를 찾는 중…</p></div>
      <div class="card"><div class="setrow"><b>읽는 속도</b><div class="stepper"><button class="iconbtn" id="rs" aria-label="느리게">-</button><output>${S.rate.toFixed(1)}배</output><button class="iconbtn" id="rf" aria-label="빠르게">+</button></div></div>
      <div class="setrow"><b>목소리 높낮이</b><div class="chips">${[[0.8, '낮게'], [1, '보통'], [1.2, '높게']].map(([v, t]) => `<button class="chip${S.pitch === v ? ' on' : ''}" data-pitch="${v}">${t}</button>`).join('')}</div></div></div>
      <h2 class="sec">${ic('globe')} 성경 번역본</h2><div class="grid">${vers.versions.map((v) => `<button class="fontopt ver${v.id === currentVersion() ? ' on' : ''}" data-ver="${v.id}" ${v.available ? '' : 'disabled'}><span><span class="nm" style="font-size:1.05rem">${esc(v.name)}</span><small>${v.available ? (v.id === currentVersion() ? '사용 중' : '사용 가능') : esc(v.note || '준비 중')}</small></span>${v.id === currentVersion() ? ic('check') : ''}</button>`).join('')}</div>
      <h2 class="sec">${ic('download')} 앱</h2><div class="list"><a class="row" href="install.html"><span class="bk"><span class="bicon" style="--gc:#2e5a4b">${ic('download')}</span>설치 방법 · 다른 분께 알리기</span><small>›</small></a><a class="row" href="share.html"><span class="bk"><span class="bicon" style="--gc:#a8793a">${ic('qr')}</span>QR 코드 · 포스터 만들기</span><small>›</small></a></div>
      <h2 class="sec">${ic('bulb')} 해설 · 관련 구절</h2><div class="card"><p class="hint" style="margin:0;line-height:1.8">쉬운 해설(100장)은 초신자를 위해 AI(Claude)가 작성한 참고용 글이에요. 교회와 목회자의 가르침을 우선해 주세요.<br>관련 구절: <a href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noopener">OpenBible.info</a> 교차참조 (CC BY)</p></div>
      <h2 class="sec">${ic('image')} 사진 출처</h2><div class="card"><p class="hint" style="margin-top:0">장면 사진은 Unsplash의 무료 사진입니다. 작가분들께 감사드립니다.</p><p class="hint" style="margin-bottom:0;line-height:1.9">${PHOTO_LIST.map((x) => `${esc(SCENES[x.id].name)} — <a href="https://unsplash.com/@${x.user}?utm_source=areum_bible&utm_medium=referral" target="_blank" rel="noopener">${esc(x.name)}</a>`).join('<br>')}</p></div>
      <h2 class="sec">${ic('scroll')} 성경 본문 정보</h2><div class="card"><b>${idx ? esc(idx.version) : ''}</b><p class="hint">${idx ? esc(idx.attribution) : ''}</p><p class="hint" style="margin-bottom:0">${idx ? esc(idx.note || '') : ''}</p></div>
      <p class="foot">아름성경 · 버전 ${esc(APP_VERSION)}<br>구절 해설은 다음 단계에서 "참고용"으로 제공될 예정이에요.<br>글꼴: 프리텐다드, 마루부리, 고운바탕, 본명조(Noto Serif KR), 고운돋움 — 모두 무료 글꼴</p>`;
    window.scrollTo(0, y);
    bindPrefs(view, draw);
    view.querySelectorAll('[data-ui]').forEach((x) => (x.onclick = () => { S.ui = +x.dataset.ui; settings.save(S); applyTheme(); draw(); }));
    view.querySelectorAll('[data-ver]:not([disabled])').forEach((x) => (x.onclick = async () => { try { S.version = await useVersion(x.dataset.ver); idx = await loadIndex(); settings.save(S); toast(`${idx.version}(으)로 바꿨어요`); } catch { toast('번역본을 불러오지 못했어요'); } draw(); }));
    view.querySelectorAll('[data-pitch]').forEach((x) => (x.onclick = () => { S.pitch = +x.dataset.pitch; settings.save(S); draw(); tts.sample(S.voice, S.rate, S.pitch); }));
    drawVoices();
    $('#rs').onclick = () => { S.rate = Math.max(0.5, +(S.rate - 0.1).toFixed(1)); settings.save(S); draw(); }; $('#rf').onclick = () => { S.rate = Math.min(1.5, +(S.rate + 0.1).toFixed(1)); settings.save(S); draw(); };
  };
  draw();
});

/* ---------- 시작 ---------- */
applyTheme();
document.querySelectorAll('#tabs a').forEach((a) => a.insertAdjacentHTML('afterbegin', ic(a.dataset.i)));
window.addEventListener('hashchange', render);
useVersion(S.version).then(async (v) => { S.version = v; idx = await loadIndex(); }).catch(() => {}).finally(render);
/* ---------- 자동 업데이트 (매일한장과 같은 방식) ----------
   앱을 열 때 · 다시 화면에 띄울 때 · 30분마다 새 버전을 확인한다.
   새 버전이 들어오면 바로 새로고침. 단, 낭독 중이거나 창(카드·설정 시트·절 메뉴)이 열려 있으면
   사용자를 방해하지 않도록 다음 화면 이동 때 새로고침한다. */
let pendingReload = false;
const busy = () => !!document.querySelector('.modal, .undo') || !actions.hidden || (window.speechSynthesis && speechSynthesis.speaking);
function reloadForUpdate() { try { sessionStorage.setItem('bible.updated', '1'); } catch {} location.reload(); }
window.addEventListener('hashchange', () => { if (pendingReload) reloadForUpdate(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadSW || reloaded) return; reloaded = true;
    if (busy()) pendingReload = true; else reloadForUpdate();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    r.update();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); });
    setInterval(() => r.update(), 30 * 60 * 1000);
  }).catch(() => {});
}
try { if (sessionStorage.getItem('bible.updated')) { sessionStorage.removeItem('bible.updated'); setTimeout(() => toast('새 버전으로 업데이트했어요'), 600); } } catch {}
