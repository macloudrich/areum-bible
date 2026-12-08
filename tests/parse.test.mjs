import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRef } from '../js/parse.js';
import { BOOKS } from '../js/books.js';
const idx = JSON.parse(readFileSync(new URL('../data/krv/index.json', import.meta.url), 'utf8'));
const vc = (b, c) => idx.counts[b][c - 1] ?? null;
const P = (s) => parseRef(s, vc);

test('66권 1189장', () => { assert.equal(BOOKS.length, 66); assert.equal(BOOKS.reduce((a, b) => a + b.chapters, 0), 1189); });
test('색인 절 수 = 31102', () => { assert.equal(idx.counts.flat(2).reduce((a, b) => a + b, 0), 31102); });
test('기본 형태', () => {
  assert.deepEqual(P('요한복음 3장 16절'), { status: 'ok', book: 42, ch: 3, vs: 16 });
  assert.deepEqual(P('창세기 1장 5절 검색해줘'), { status: 'ok', book: 0, ch: 1, vs: 5 });
  assert.deepEqual(P('요3:16'), { status: 'ok', book: 42, ch: 3, vs: 16 });
  assert.deepEqual(P('마 5'), { status: 'ok', book: 39, ch: 5, vs: null });
  assert.deepEqual(P('시편 이십삼편 일절'), { status: 'ok', book: 18, ch: 23, vs: 1 });
});
test('없는 구절', () => {
  assert.equal(P('창세기 51장').status, 'nochapter');
  assert.equal(P('창세기 1장 32절').status, 'noverse');
  assert.equal(P('요한복음 3장 36절').status, 'ok');
  assert.equal(P('요한복음 3장 37절').status, 'noverse');
  assert.equal(P('시편 119편 176절').status, 'ok');
  assert.equal(P('시편 119편 177절').status, 'noverse');
});
test('요한 모호 / 인식 불가 / 범위', () => {
  assert.equal(P('요한 3장 16절').status, 'ambiguous');
  assert.equal(P('아무말 대잔치').status, 'unrecognized');
  assert.equal(P('창세기 1장 1절부터 5절까지').status, 'range');
  assert.equal(P('').status, 'empty');
});
test('모든 책·장·절이 자기 자신으로 파싱된다(전수)', () => {
  for (const b of BOOKS) for (let c = 1; c <= b.chapters; c++) {
    const n = idx.counts[b.id][c - 1];
    assert.equal(P(`${b.name} ${c}장 ${n}절`).status, 'ok', `${b.name} ${c}:${n}`);
    assert.equal(P(`${b.name} ${c}장 ${n + 1}절`).status, 'noverse', `${b.name} ${c}:${n + 1}`);
  }
});
import { COURSES } from '../js/courses.js';
test('코스: 일수 = 장 수, 핵심 구절이 실제로 존재', () => {
  for (const c of COURSES) {
    assert.equal(c.days.length, BOOKS[c.book].chapters, c.id);
    c.days.forEach(([t, kv], i) => { const n = idx.counts[c.book][i]; assert.ok(kv >= 1 && kv <= n, `${c.id} ${i + 1}:${kv} (최대 ${n})`); });
  }
});
import { VOTD } from '../js/votd.js';
test('오늘의 말씀 구절이 모두 존재', () => { for (const [b, c, v] of VOTD) assert.ok(idx.counts[b][c - 1] >= v, `${b} ${c}:${v}`); });
import { sceneChapters, SCENES } from '../js/scenes.js';
test('그림이 연결된 장이 모두 실제로 존재', () => { const l = sceneChapters(); assert.ok(l.length >= 60); for (const [b, c] of l) assert.ok(c >= 1 && c <= BOOKS[b].chapters, `${b}:${c}`); assert.equal(Object.keys(SCENES).length, 17); });
