#!/usr/bin/env python3
"""장별 해설(scripts/notes/n*.py) → data/notes.json
형식: {"책:장": {"t": 제목, "s": 요약, "k": [[절, 풀이], ...], "a": 적용}}
절 번호가 개역한글 데이터에 실제로 있는지 검증합니다.
"""
import json, os, re, sys, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
counts = json.load(open(os.path.join(ROOT, 'data/krv/index.json'), encoding='utf-8'))['counts']

norm = lambda x: re.sub(r'[^가-힣0-9]', '', x)
out, errs = {}, []
for i in range(1, 5):
    p = os.path.join(ROOT, f'scripts/notes/n{i}.py')
    spec = importlib.util.spec_from_file_location(f'n{i}', p)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for b, c, t, s, ks, a in m.NOTES:
        key = f'{b}:{c}'
        if key in out: errs.append(f'중복 {key}')
        if not (0 <= b < 66 and 1 <= c <= len(counts[b])):
            errs.append(f'장 없음 {key}'); continue
        for v, _ in ks:
            if not 1 <= v <= counts[b][c - 1]: errs.append(f'절 없음 {key}:{v}')
        # 큰따옴표 인용은 개역한글 본문과 일치해야 함 (... 로 생략 허용)
        txt = norm(''.join(json.load(open(os.path.join(ROOT, f'data/krv/books/{b}.json'), encoding='utf-8'))[c - 1]))
        for part in [s, a] + [n for _, n in ks]:
            for q in re.findall(r'"([^"]+)"', part):
                for seg in q.split('...'):
                    if norm(seg) not in txt: errs.append(f'인용 불일치 {key}: {seg}')
        out[key] = {'t': t, 's': s, 'k': sorted([[v, n] for v, n in ks]), 'a': a}

if errs:
    print('\n'.join(errs)); sys.exit(1)
dst = os.path.join(ROOT, 'data/notes.json')
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(out)}장 해설 → data/notes.json ({os.path.getsize(dst)//1024}KB)')
