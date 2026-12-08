#!/usr/bin/env python3
"""허락받은 번역본 텍스트 → 앱 데이터(data/<id>/) 변환 + 검증 + data/versions.json 등록.

사용 예 (개역개정):
  python3 scripts/build_version.py 받은파일.txt --id nkrv --name 개역개정 \\
      --attribution "성경전서 개역개정판 © 대한성서공회. 대한성서공회의 허락을 받아 사용함"

입력 형식(한 줄에 한 절, 자동 인식):
  창1:1 태초에 …            (약어+장:절)
  창세기 1:1 태초에 …        (이름 장:절)
  1<TAB>1<TAB>1<TAB>태초에 … (책번호 1~66, 장, 절, 본문)
본문 문자열은 바꾸지 않는다(앞뒤 공백만 제거). 장·절 구성이 개역한글과 다르면 목록을 보여 주고 중단한다
(--allow-diff 로 계속 가능). 이 데이터는 공개 저장소에 올리지 말 것.
"""
import argparse, json, os, re, sys, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = open(os.path.join(ROOT, 'js/books.js'), encoding='utf-8').read()
BOOKS = [(n, a, int(c)) for n, a, c in re.findall(r"\['([^']+)', '([^']+)', (\d+), '[ON]'\]", js)]
assert len(BOOKS) == 66, '책 목록 읽기 실패'
NAMES = sorted([(n, i) for i, (n, a, c) in enumerate(BOOKS)] + [(a, i) for i, (n, a, c) in enumerate(BOOKS)], key=lambda x: -len(x[0]))
REF = re.compile(r'^\s*(\D+?)\s*(\d+)\s*[:장]\s*(\d+)\s*절?\s+(.*\S)\s*$')
TSV = re.compile(r'^\s*(\d{1,2})[\t,](\d+)[\t,](\d+)[\t,](.*\S)\s*$')

def book_of(name):
    name = name.strip()
    for n, i in NAMES:
        if name == n: return i
    return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('--id', required=True); ap.add_argument('--name', required=True)
    ap.add_argument('--attribution', required=True); ap.add_argument('--note', default='')
    ap.add_argument('--allow-diff', action='store_true')
    a = ap.parse_args()
    if not re.fullmatch(r'[a-z0-9]+', a.id): sys.exit('--id 는 영문 소문자/숫자만')
    data, bad = {}, []
    for ln, line in enumerate(open(a.src, encoding='utf-8-sig'), 1):
        line = unicodedata.normalize('NFC', line.rstrip('\n'))
        if not line.strip(): continue
        m = TSV.match(line)
        if m: b = int(m[1]) - 1 if 1 <= int(m[1]) <= 66 else None; c, v, t = int(m[2]), int(m[3]), m[4]
        else:
            m = REF.match(line)
            if not m: bad.append(f'{ln}행 형식 인식 불가: {line[:40]}'); continue
            b, c, v, t = book_of(m[1]), int(m[2]), int(m[3]), m[4]
        if b is None: bad.append(f'{ln}행 책 이름 인식 불가: {line[:40]}'); continue
        if (b, c, v) in data: bad.append(f'{ln}행 중복: {BOOKS[b][0]} {c}:{v}')
        data[(b, c, v)] = t.strip()
    if bad: sys.exit('입력 오류:\n  ' + '\n  '.join(bad[:30]))
    ref = json.load(open(os.path.join(ROOT, 'data/krv/index.json'), encoding='utf-8'))['counts']
    counts, out, diffs = [], [], []
    for b, (name, _, chs) in enumerate(BOOKS):
        bc, bo = [], []
        for c in range(1, chs + 1):
            vs = sorted(v for (bb, cc, v) in data if bb == b and cc == c)
            if not vs or vs != list(range(1, len(vs) + 1)): diffs.append(f'{name} {c}장: 절 번호가 비었거나 건너뜀'); vs = vs or []
            if len(vs) != ref[b][c - 1]: diffs.append(f'{name} {c}장: {len(vs)}절 (개역한글 {ref[b][c - 1]}절)')
            bc.append(len(vs)); bo.append([data.get((b, c, i), '') for i in range(1, (max(vs) if vs else 0) + 1)])
        counts.append(bc); out.append(bo)
    extra = [k for k in data if k[1] > BOOKS[k[0]][2]]
    if extra: diffs.append(f'없는 장에 속한 절 {len(extra)}개')
    if diffs and not a.allow_diff: sys.exit('구성 차이:\n  ' + '\n  '.join(diffs[:40]) + '\n(확인 후 계속하려면 --allow-diff)')
    d = os.path.join(ROOT, 'data', a.id); os.makedirs(os.path.join(d, 'books'), exist_ok=True)
    for b, bo in enumerate(out):
        json.dump(bo, open(os.path.join(d, 'books', f'{b}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'id': a.id, 'version': a.name, 'attribution': a.attribution, 'note': a.note, 'counts': counts},
              open(os.path.join(d, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    vp = os.path.join(ROOT, 'data/versions.json'); vj = json.load(open(vp, encoding='utf-8'))
    for v in vj['versions']:
        if v['id'] == a.id: v.update(name=a.name, available=True); v.pop('note', None); break
    else: vj['versions'].append({'id': a.id, 'name': a.name, 'available': True})
    json.dump(vj, open(vp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'OK {a.name}: {len(data)}절 → data/{a.id}/ (sw.js 의 VERSION 숫자를 올리세요)')

if __name__ == '__main__':
    main()
