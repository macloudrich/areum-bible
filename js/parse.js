import { BOOKS } from './books.js';

const EXTRA = {
  요한일서: ['요한1서'], 요한이서: ['요한2서'], 요한삼서: ['요한3서'], 요한계시록: ['계시록'],
  고린도전서: ['고린도1서'], 고린도후서: ['고린도2서'], 데살로니가전서: ['데살로니가1서'], 데살로니가후서: ['데살로니가2서'],
  디모데전서: ['디모데1서'], 디모데후서: ['디모데2서'], 베드로전서: ['베드로1서'], 베드로후서: ['베드로2서'],
  사무엘상: ['사무엘1서'], 사무엘하: ['사무엘2서'], 열왕기상: ['열왕기1서'], 열왕기하: ['열왕기2서'], 역대상: ['역대1서'], 역대하: ['역대2서'],
};

const ALIAS = [];
for (const b of BOOKS) {
  const set = new Set([b.name, b.abbr, ...(EXTRA[b.name] ?? [])]);
  const m = b.name.match(/^(.{2,})(복음|서|기)$/);
  if (m && b.name !== '요한복음') set.add(m[1]); // 예) 창세기→창세, 로마서→로마 ("요한"은 모호해서 제외)
  set.forEach((a) => ALIAS.push({ a, id: b.id }));
}
const JOHN_AMBIG = ['요한복음', '요한일서', '요한이서', '요한삼서'].map((n) => BOOKS.findIndex((b) => b.name === n));

const DIG = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 영: 0, 공: 0 };

/** "16", "십육", "이십삼", "백오십" → 숫자. 해석 불가면 NaN */
export function koNum(s) {
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  let total = 0, cur = 0, seen = false;
  for (const c of s) {
    if (c in DIG) { cur = DIG[c]; seen = true; }
    else if (c === '십') { total += (cur || 1) * 10; cur = 0; seen = true; }
    else if (c === '백') { total += (cur || 1) * 100; cur = 0; seen = true; }
    else return NaN;
  }
  return seen ? total + cur : NaN;
}

const CMD = /(검색해주세요|검색해줘|검색|찾아주세요|찾아줘|찾아|보여주세요|보여줘|보여|알려주세요|알려줘|알려|열어줘|열어|읽어줘|읽어|이동해줘|이동|해주세요|해줘|주세요|줘|좀|부탁해요|부탁|해요)/g;
const NUM = '(?:\\d+|[일이삼사오육칠팔구십백영공]+)';
const TAIL = new RegExp(`^(${NUM})(?:장|편|:|\\.)?(?:(${NUM})절?)?$`);

export function parseRef(raw, verseCount = () => null) {
  const s = String(raw ?? '').replace(CMD, '').replace(/\s+/g, '').replace(/[,!?。]/g, '');
  if (!s) return { status: 'empty' };
  if (/(부터|까지|~|-|에서)/.test(s)) return { status: 'range' };

  const cands = ALIAS.filter((x) => s.startsWith(x.a));
  if (s.startsWith('요한')) cands.push({ a: '요한', id: -1 });
  cands.sort((p, q) => q.a.length - p.a.length);

  for (const c of cands) {
    const rest = s.slice(c.a.length);
    if (c.id === -1) {
      if (rest === '' || TAIL.test(rest)) return { status: 'ambiguous', options: JOHN_AMBIG, rest };
      continue;
    }
    if (rest === '') return { status: 'book', book: c.id };
    const m = rest.match(TAIL);
    if (!m) continue;
    const ch = koNum(m[1]);
    const vs = m[2] !== undefined ? koNum(m[2]) : null;
    if (Number.isNaN(ch) || (vs !== null && Number.isNaN(vs))) continue;
    return validate(c.id, ch, vs, verseCount);
  }
  return { status: 'unrecognized' };
}

export function validate(book, ch, vs, verseCount) {
  const b = BOOKS[book];
  if (ch < 1 || ch > b.chapters) return { status: 'nochapter', book, max: b.chapters };
  if (vs !== null) {
    const max = verseCount(book, ch);
    if (vs < 1 || (max !== null && vs > max) || vs > 176) return { status: 'noverse', book, ch, max };
  }
  return { status: 'ok', book, ch, vs };
}
