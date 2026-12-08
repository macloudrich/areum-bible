import { BOOKS, GOSPEL_IDS, refName } from './books.js';
import { parseRef } from './parse.js';
import { loadBook, loadIndex, verseCount, loadVersions, useVersion, currentVersion } from './data.js';
import { settings, SIZES, last, highlights, bookmarks, progress } from './store.js';
import { COURSES, courseById } from './courses.js';
import { THEMES, drawCard, toBlob } from './card.js';
import { APP_NAME } from './config.js';
import * as tts from './tts.js';
import { listen, voiceSupported } from './voice.js';
import { env, canPromptInstall, promptInstall } from './install.js';

const $ = (s) => document.querySelector(s);
const view = $('#view'), title = $('#title'), actions = $('#actions');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let S = settings.get(), idx = null;

function applyTheme() { document.body.classList.toggle('dark', S.dark); document.documentElement.style.setProperty('--fs', SIZES[S.size] + 'px'); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2800); }
const vName = () => (idx ? idx.version : '');
const setTitle = (t, extra = '') => { title.textContent = t; document.title = t + ' · 아름성경'; };

/* ---------- 라우터 ---------- */
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
async function render() {
  tts.stop(); actions.hidden = true; document.body.classList.remove('act');
  const h = location.hash.replace(/^#/, '') || '/';
  for (const [re, fn] of routes) { const m = h.match(re); if (m) { if (!h.startsWith('/read')) window.scrollTo(0, 0); await fn(...m.slice(1)); mark(h); view.focus({ preventScroll: true }); return; } }
  location.hash = '#/';
}
function mark(h) {
  const t = h === '/' ? 'home' : h.startsWith('/books') || h.startsWith('/read') ? 'books' : h.slice(1).split('/')[0];
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.t === t));
}

/* ---------- 홈 ---------- */
route(/^\/$/, () => {
  setTitle('아름성경');
  const l = last.get(); const e = env();
  let h = '';
  if (!e.standalone) h += `<div class="card banner"><b>📲 앱처럼 설치하면 더 편해요</b><p class="hint">홈 화면에 아이콘이 생기고, 인터넷이 없어도 읽을 수 있어요.</p><a class="btn pri block" href="install.html">설치 방법 보기</a></div>`;
  if (l) h += `<a class="btn pri block" style="min-height:64px;font-size:1.15rem" href="#/read/${l.b}/${l.c}">📖 이어 읽기 — ${esc(refName(l.b, l.c))}</a>`;
  h += `<h2>복음서 바로가기</h2><div class="grid g4">` + GOSPEL_IDS.map((id) => `<a class="btn gospel" href="#/books/${id}"><span>${BOOKS[id].abbr} · ${BOOKS[id].name}</span><small>${BOOKS[id].chapters}장</small></a>`).join('') + `</div>`;
  h += `<h2>처음 읽기 코스</h2>` + COURSES.map(courseCard).join('');
  h += `<h2>말로 또는 글로 찾기</h2><a class="btn block" href="#/search">🔍 "요한복음 3장 16절" 찾기</a>`;
  h += `<p class="foot">${idx ? esc(idx.attribution) : ''}</p>`;
  view.innerHTML = h;
});

function courseCard(c) {
  const p = progress.of(c.id), n = c.days.length, d = p.done.length, next = progress.nextDay(c.id, n);
  const pct = Math.round((d / n) * 100);
  const btn = next ? `<a class="btn pri block" href="${dayHref(c, next)}">${d ? `${next}일차 이어 읽기` : '1일차 시작하기'} — ${esc(c.days[next - 1][0])}</a>` : `<a class="btn block" href="#/course/${c.id}">🎉 완주했어요! 다시 보기</a>`;
  return `<div class="card course" style="--cc:${c.color}"><div class="ch"><b>${esc(c.title)}</b><span class="badge">${esc(c.sub)}</span></div>
    <div class="pbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="hint" style="margin:6px 0 10px">${d} / ${n}일 읽음 · <a href="#/course/${c.id}">전체 일정 보기</a></p>${btn}</div>`;
}
const dayHref = (c, day) => `#/read/${c.book}/${day}?c=${c.id}-${day}`;

/* ---------- 코스 ---------- */
route(/^\/course\/(\w+)$/, (id) => {
  const c = courseById(id); if (!c) return (location.hash = '#/');
  setTitle(c.sub);
  const draw = () => {
    const p = progress.of(c.id), next = progress.nextDay(c.id, c.days.length);
    view.innerHTML = `<h2 style="margin-top:4px">${esc(c.title)}</h2><p>${esc(c.intro)}</p>${courseCard(c)}
      <div class="list">${c.days.map(([t, kv], i) => { const day = i + 1, done = p.done.includes(day);
        return `<a class="row day${done ? ' done' : ''}${day === next ? ' now' : ''}" href="${dayHref(c, day)}"><span><b class="dn">${done ? '✓' : day}</b> ${esc(t)}<br><small>${BOOKS[c.book].abbr} ${day}장 · 핵심 ${day}:${kv}</small></span><small>${done ? '읽음' : day === next ? '오늘' : ''}</small></a>`; }).join('')}</div>
      ${p.done.length ? '<button class="btn block" id="reset" style="margin-top:16px">처음부터 다시 하기</button>' : ''}`;
    const r = $('#reset'); if (r) r.onclick = () => { if (confirm('진행 기록을 지울까요?')) { progress.reset(c.id); draw(); } };
  };
  draw();
});

/* ---------- 책 목록 / 장 격자 ---------- */
let testament = 'N';
route(/^\/books$/, () => {
  setTitle('성경');
  const list = (t) => BOOKS.filter((b) => b.testament === t);
  const draw = () => {
    const gos = testament === 'N' ? `<h2>복음서</h2><div class="grid g4">${GOSPEL_IDS.map((id) => `<a class="btn gospel" href="#/books/${id}"><span>${BOOKS[id].abbr} · ${BOOKS[id].name}</span></a>`).join('')}</div><h2>신약 전체</h2>` : '<h2>구약 전체</h2>';
    view.innerHTML = `<div class="tabsw"><button class="btn ${testament === 'N' ? 'on' : ''}" data-t="N">신약</button><button class="btn ${testament === 'O' ? 'on' : ''}" data-t="O">구약</button></div>${gos}<div class="list">${list(testament).map((b) => `<a class="row" href="#/books/${b.id}">${b.name}<small>${b.chapters}장</small></a>`).join('')}</div>`;
    view.querySelectorAll('[data-t]').forEach((x) => (x.onclick = () => { testament = x.dataset.t; draw(); }));
  };
  draw();
});
route(/^\/books\/(\d+)$/, (id) => {
  const b = BOOKS[+id]; if (!b) return (location.hash = '#/books');
  setTitle(b.name); testament = b.testament;
  view.innerHTML = `<p class="hint">장을 눌러 주세요</p><div class="grid g5">${Array.from({ length: b.chapters }, (_, i) => `<a class="btn chap" href="#/read/${b.id}/${i + 1}">${i + 1}</a>`).join('')}</div>`;
});

/* ---------- 읽기 ---------- */
route(/^\/read\/(\d+)\/(\d+)(?:\/(\d+))?(?:\?c=(\w+)-(\d+))?$/, async (bid, cid, vid, crs, cday) => {
  const b = +bid, c = +cid, bk = BOOKS[b];
  if (!bk || c < 1 || c > bk.chapters) return (location.hash = '#/books');
  setTitle(`${bk.name} ${c}장`); last.save(b, c);
  view.innerHTML = '<p class="hint">불러오는 중…</p>';
  let data; try { data = await loadBook(b); } catch { view.innerHTML = '<div class="card">본문을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</div>'; return; }
  const texts = data[c - 1], hl = highlights.of(b, c);
  const prev = c > 1 ? `#/read/${b}/${c - 1}` : b > 0 ? `#/read/${b - 1}/${BOOKS[b - 1].chapters}` : null;
  const next = c < bk.chapters ? `#/read/${b}/${c + 1}` : b < 65 ? `#/read/${b + 1}/1` : null;
  const course = crs ? courseById(crs) : null, day = +cday;
  let ctop = '', cbot = '';
  if (course && day >= 1 && day <= course.days.length) {
    const [t, kv] = course.days[day - 1];
    ctop = `<div class="card course" style="--cc:${course.color};margin-top:0"><small>${esc(course.sub)} · ${day}일차</small><div><b>${esc(t)}</b></div><p class="hint" style="margin:6px 0 0">오늘의 핵심 구절: <a href="#" data-kv="${kv}">${c}장 ${kv}절</a> (노란색으로 표시했어요)</p></div>`;
    cbot = `<button class="btn pri block" id="doneBtn" style="min-height:64px;font-size:1.1rem;margin-top:18px">${progress.of(course.id).done.includes(day) ? '✓ 읽음으로 표시됨 · 코스로 돌아가기' : '✅ 오늘 읽기 완료'}</button>`;
  }
  const navh = `<div class="nav2">${prev ? `<a class="btn" href="${prev}">◀ 이전 장</a>` : ''}${next ? `<a class="btn pri" href="${next}">다음 장 ▶</a>` : ''}</div>`;
  view.innerHTML = `<div class="nav2" style="margin-top:0"><button class="btn pri" id="readAll">🔊 이 장 듣기</button><a class="btn" href="#/books/${b}">장 목록</a></div>${ctop}<div class="verses" id="vs">${texts.map((t, i) => vHtml(b, c, i + 1, t, hl[i + 1])).join('')}</div>${cbot}${course ? '' : navh}`;
  if (ctop) { const kv = course.days[day - 1][1]; $(`#vs [data-v="${kv}"]`)?.classList.add('key'); view.querySelector('[data-kv]').onclick = (e) => { e.preventDefault(); $(`#vs [data-v="${kv}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    $('#doneBtn').onclick = () => { const was = progress.of(course.id).done.includes(day); if (!was) { const p = progress.mark(course.id, day); toast(p.done.length === course.days.length ? '🎉 코스를 모두 마쳤어요!' : `${day}일차 완료! 잘하셨어요`); } location.hash = `#/course/${course.id}`; }; }
  let sel = null;
  const vs = $('#vs');
  vs.onclick = (e) => { const el = e.target.closest('.v'); if (!el) return; select(+el.dataset.v); };
  function select(v) {
    sel = v; vs.querySelectorAll('.v').forEach((x) => x.classList.toggle('sel', +x.dataset.v === v));
    const bm = bookmarks.has(b, c, v);
    actions.hidden = false; document.body.classList.add('act');
    actions.innerHTML = `<div class="ref">${esc(refName(b, c, v))}</div><div class="bar">
      <button class="btn sw c1" data-hl="1" aria-label="노랑 표시"></button><button class="btn sw c2" data-hl="2" aria-label="초록 표시"></button><button class="btn sw c3" data-hl="3" aria-label="파랑 표시"></button><button class="btn sw x" data-hl="0" aria-label="표시 지우기">✕</button>
      <button class="btn" id="aBm">${bm ? '★ 북마크 해제' : '☆ 북마크'}</button>
      <button class="btn" id="aTts">🔊 여기부터 듣기</button>
      <button class="btn" id="aExp">💡 해설</button><button class="btn" id="aCard">🖼 카드 만들기</button><button class="btn" id="aCp">복사</button><button class="btn" id="aClose">닫기</button></div>`;
    actions.querySelectorAll('[data-hl]').forEach((x) => (x.onclick = () => { const k = +x.dataset.hl; highlights.set(b, c, sel, k ? k : null); const el = vs.querySelector(`[data-v="${sel}"]`); el.classList.remove('h1', 'h2', 'h3'); if (k) el.classList.add('h' + k); }));
    $('#aBm').onclick = () => { const on = bookmarks.toggle(b, c, sel); toast(on ? '북마크에 담았어요' : '북마크를 뺐어요'); refreshBm(); select(sel); };
    $('#aTts').onclick = () => readFrom(sel);
    $('#aCard').onclick = () => openCard(refName(b, c, sel), texts[sel - 1]);
    $('#aExp').onclick = () => toast('구절 해설은 준비 중이에요.');
    $('#aCp').onclick = async () => { const t = `${refName(b, c, sel)}\n${texts[sel - 1]}\n(${vName()})`; try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch { toast('이 환경에서는 복사할 수 없어요'); } };
    $('#aClose').onclick = () => { actions.hidden = true; document.body.classList.remove('act'); sel = null; vs.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); };
  }
  function refreshBm() { vs.querySelectorAll('.v').forEach((el) => { const has = bookmarks.has(b, c, +el.dataset.v); const m = el.querySelector('.bm'); if (has && !m) el.insertAdjacentHTML('beforeend', '<span class="bm">★</span>'); if (!has && m) m.remove(); }); }
  function readFrom(start) {
    if (!tts.ttsSupported()) return toast('이 기기에서는 낭독을 지원하지 않아요.');
    const items = texts.map((t, i) => ({ v: i + 1, text: `${i + 1}절. ${t}` })).filter((x) => x.v >= start);
    const btn = $('#readAll'); btn.textContent = '⏹ 멈추기'; btn.dataset.on = '1';
    tts.speak(items, S.rate, (it) => { vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); const el = vs.querySelector(`[data-v="${it.v}"]`); el.classList.add('speaking'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
      () => { vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); btn.textContent = '🔊 이 장 듣기'; btn.dataset.on = ''; });
  }
  $('#readAll').onclick = (e) => { if (e.currentTarget.dataset.on) { tts.stop(); e.currentTarget.textContent = '🔊 이 장 듣기'; e.currentTarget.dataset.on = ''; vs.querySelectorAll('.speaking').forEach((x) => x.classList.remove('speaking')); } else readFrom(1); };
  if (vid) { const v = +vid; if (v >= 1 && v <= texts.length) { select(v); vs.querySelector(`[data-v="${v}"]`).scrollIntoView({ block: 'center' }); } }
  window.scrollTo(0, 0); if (vid) vs.querySelector(`[data-v="${vid}"]`)?.scrollIntoView({ block: 'center' });
});
/* ---------- 이미지 카드 ---------- */
function openCard(ref, text) {
  tts.stop();
  let theme = S.cardTheme || 'dawn';
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', '말씀 카드');
  m.innerHTML = `<div class="sheet"><div class="mh"><b>말씀 카드</b><button class="btn" data-x>닫기</button></div>
    <canvas id="cardCv" aria-label="${esc(ref)} 말씀 카드 미리보기"></canvas>
    <div class="themes">${THEMES.map((t) => `<button class="th${t.id === theme ? ' on' : ''}" data-th="${t.id}" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]})" aria-label="${t.name}"><span style="color:${t.fg}">${t.name}</span></button>`).join('')}</div>
    <div class="grid" style="grid-template-columns:1fr 1fr"><button class="btn pri" id="cShare">📤 보내기</button><button class="btn" id="cSave">💾 사진 저장</button></div>
    <p class="hint" style="margin:8px 0 0">카톡·문자로 보내거나 사진으로 저장할 수 있어요.</p></div>`;
  document.body.appendChild(m); document.body.classList.add('modal-open');
  const cv = m.querySelector('#cardCv');
  const draw = () => drawCard(cv, { text, ref, theme, appName: APP_NAME, version: vName() });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw); draw();
  const close = () => { m.remove(); document.body.classList.remove('modal-open'); };
  m.onclick = (e) => { if (e.target === m || e.target.hasAttribute('data-x')) close(); };
  m.querySelectorAll('[data-th]').forEach((x) => (x.onclick = () => { theme = x.dataset.th; S.cardTheme = theme; settings.save(S); m.querySelectorAll('.th').forEach((y) => y.classList.toggle('on', y === x)); draw(); }));
  const fname = `${ref.replace(/\s+/g, '')}.png`;
  const save = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await toBlob(cv)); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('사진을 저장했어요'); };
  m.querySelector('#cSave').onclick = save;
  m.querySelector('#cShare').onclick = async () => {
    try {
      const file = new File([await toBlob(cv)], fname, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: ref, text: `${ref} (${vName()})` }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    toast('이 기기에서는 바로 보내기가 안 돼요. 사진으로 저장할게요.'); save();
  };
}
function vHtml(b, c, v, t, h) { return `<div class="v${h ? ' h' + h : ''}" data-v="${v}"><sup>${v}</sup>${esc(t)}${bookmarks.has(b, c, v) ? '<span class="bm">★</span>' : ''}</div>`; }

/* ---------- 구절 찾기 (글자/음성) ---------- */
route(/^\/search$/, () => {
  setTitle('구절 찾기');
  view.innerHTML = `<p>예: <b>요한복음 3장 16절</b>, <b>마 5</b>, <b>요3:16</b>, <b>창세기 1장 5절 검색해줘</b></p>
    <input type="text" id="q" placeholder="찾을 구절을 입력하세요" autocomplete="off" enterkeyhint="search">
    <div class="grid" style="margin-top:12px"><button class="btn pri block" id="go">찾기</button>${voiceSupported() ? '<button class="btn block" id="mic">🎤 말로 찾기</button>' : '<p class="hint">이 브라우저는 음성 인식을 지원하지 않아 글자로만 찾을 수 있어요. (안드로이드 크롬에서 말로 찾기가 가능해요)</p>'}</div><div id="res"></div>`;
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
  $('#go').onclick = () => run(q.value); q.onkeydown = (e) => { if (e.key === 'Enter') run(q.value); };
  const mic = $('#mic');
  if (mic) mic.onclick = () => {
    mic.textContent = '🎤 듣고 있어요… 말씀하세요';
    listen((t) => { q.value = t; res.innerHTML = `<div class="card">이렇게 들었어요: <b>${esc(t)}</b><div class="nav2"><button class="btn pri" id="ok">맞아요, 열기</button><button class="btn" id="no">다시 말하기</button></div></div>`; $('#ok').onclick = () => run(t); $('#no').onclick = () => mic.click(); },
      (err) => toast(err === 'not-allowed' ? '마이크 사용을 허용해 주세요. 글자로도 찾을 수 있어요.' : '음성을 알아듣지 못했어요. 글자로 입력해 보세요.'),
      () => (mic.textContent = '🎤 말로 찾기'));
  };
});

/* ---------- 내 서랍 ---------- */
route(/^\/drawer$/, async () => {
  setTitle('내 서랍');
  const bm = bookmarks.all(), hl = highlights.all();
  const hk = Object.keys(hl).map((k) => k.split(':').map(Number).concat(hl[k]));
  const row = (b, c, v, extra = '') => `<a class="row" href="#/read/${b}/${c}/${v}"><span>${esc(refName(b, c, v))}${extra}</span><small>열기 ›</small></a>`;
  view.innerHTML = `<h2>북마크 (${bm.length})</h2>${bm.length ? `<div class="list">${bm.map((x) => row(x.b, x.c, x.v)).join('')}</div>` : '<p class="hint">읽다가 절을 눌러 ☆ 북마크를 담아 보세요.</p>'}
    <h2>하이라이트 (${hk.length})</h2>${hk.length ? `<div class="list">${hk.map(([b, c, v, k]) => row(b, c, v, ` <span class="badge">${['', '노랑', '초록', '파랑'][k]}</span>`)).join('')}</div>` : '<p class="hint">절을 눌러 색깔 동그라미를 눌러 보세요.</p>'}
    <p class="foot">이 기록은 이 기기에만 저장돼요. (다른 기기와 맞추는 기능은 다음 버전에서 제공됩니다.)</p>`;
});

/* ---------- 설정 ---------- */
route(/^\/settings$/, async () => {
  setTitle('설정'); const vers = await loadVersions();
  const draw = () => {
    view.innerHTML = `<h2>글씨 크기</h2><div class="card"><div class="sz"><button class="btn" id="sm">가-</button><b style="flex:1;text-align:center">${S.size + 1} / 5단계</b><button class="btn" id="lg">가+</button></div><div class="sample">태초에 하나님이 천지를 창조하시니라</div></div>
      <h2>화면</h2><button class="btn block" id="dk">${S.dark ? '☀️ 밝은 화면으로' : '🌙 어두운 화면으로'}</button>
      <h2>낭독 속도</h2><div class="card"><div class="sz"><button class="btn" id="rs">느리게</button><b style="flex:1;text-align:center">${S.rate.toFixed(1)}배</b><button class="btn" id="rf">빠르게</button></div></div>
      <h2>앱 설치</h2><a class="btn block" href="install.html">설치 방법 / 다른 사람에게 공유</a>
      <h2>성경 번역본</h2><div class="grid">${vers.versions.map((v) => `<button class="btn block ver${v.id === currentVersion() ? ' pri' : ''}" data-ver="${v.id}" ${v.available ? '' : 'disabled'}>${v.id === currentVersion() ? '✓ ' : ''}${esc(v.name)}${v.available ? '' : ` <small>(${esc(v.note || '준비 중')})</small>`}</button>`).join('')}</div>
      <h2>성경 본문 정보</h2><div class="card"><b>${idx ? esc(idx.version) : ''}</b><p class="hint">${idx ? esc(idx.attribution) : ''}</p><p class="hint">${idx ? esc(idx.note) : ''}</p></div>
      <h2>구절 해설</h2><p class="hint">구절별 해설은 다음 단계에서 제공될 예정이에요. 제공될 때는 "참고용"으로 표시됩니다.</p>`;
    const save = () => { settings.save(S); applyTheme(); draw(); };
    $('#sm').onclick = () => { S.size = Math.max(0, S.size - 1); save(); }; $('#lg').onclick = () => { S.size = Math.min(SIZES.length - 1, S.size + 1); save(); };
    $('#dk').onclick = () => { S.dark = !S.dark; save(); };
    view.querySelectorAll('[data-ver]:not([disabled])').forEach((x) => (x.onclick = async () => { try { S.version = await useVersion(x.dataset.ver); idx = await loadIndex(); settings.save(S); toast(`${idx.version}(으)로 바꿨어요`); } catch { toast('번역본을 불러오지 못했어요'); } draw(); }));
    $('#rs').onclick = () => { S.rate = Math.max(0.5, +(S.rate - 0.1).toFixed(1)); save(); }; $('#rf').onclick = () => { S.rate = Math.min(1.5, +(S.rate + 0.1).toFixed(1)); save(); };
  };
  draw();
});

/* ---------- 시작 ---------- */
applyTheme();
window.addEventListener('hashchange', render);
useVersion(S.version).then(async (v) => { S.version = v; idx = await loadIndex(); }).catch(() => {}).finally(render);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
