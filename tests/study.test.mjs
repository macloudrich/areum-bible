// 해설·관련 구절 데이터가 실제 본문 범위 안에 있는지 확인
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const counts = JSON.parse(readFileSync('data/krv/index.json', 'utf8')).counts;
const ok = (b, c, v) => b >= 0 && b < 66 && c >= 1 && c <= counts[b].length && v >= 1 && v <= counts[b][c - 1];
test('해설 100장, 핵심 구절 번호가 모두 유효', () => {
  const n = JSON.parse(readFileSync('data/notes.json', 'utf8'));
  assert.equal(Object.keys(n).length, 100);
  for (const [k, x] of Object.entries(n)) {
    const [b, c] = k.split(':').map(Number);
    assert.ok(x.t && x.s && x.a && x.k.length, k);
    for (const [v] of x.k) assert.ok(ok(b, c, v), `${k}:${v}`);
  }
});
test('관련 구절 참조가 모두 유효', () => {
  let total = 0;
  for (let b = 0; b < 66; b++) {
    const f = `data/xref/${b}.json`; if (!existsSync(f)) continue;
    for (const [k, refs] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) {
      const [c, v] = k.split(':').map(Number); assert.ok(ok(b, c, v), `${b} ${k}`);
      for (const [rb, rc, rv, re] of refs) { assert.ok(ok(rb, rc, rv) && ok(rb, rc, re) && re >= rv, `${b} ${k} → ${rb}:${rc}:${rv}-${re}`); total++; }
    }
  }
  assert.ok(total > 60000);
});
