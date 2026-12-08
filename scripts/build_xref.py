#!/usr/bin/env python3
"""OpenBible.info 교차참조(CC BY) → data/xref/<책번호>.json
입력: scrollmapper/bible_databases 의 formats/sqlite/extras/cross_references_*.db
사용: python3 scripts/build_xref.py <db 폴더> [--top 6] [--min-votes 5]
출력 형식: {"장:절": [[책,장,절,끝절], ...]}  (추천 수가 많은 순)
"""
import argparse, glob, json, os, re, sqlite3, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"]
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower()).replace('psalm', 'psalms').replace('psalmss', 'psalms').replace('songofsongs', 'songofsolomon').replace('revelationofjohn', 'revelation')
IDX = {norm(n): i for i, n in enumerate(EN)}
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--top', type=int, default=6); ap.add_argument('--min-votes', type=int, default=5)
a = ap.parse_args()
counts = json.load(open(os.path.join(ROOT, 'data/krv/index.json'), encoding='utf-8'))['counts']
ok = lambda b, c, v: 0 <= b < 66 and 1 <= c <= len(counts[b]) and 1 <= v <= counts[b][c - 1]
rows, unknown, bad = [], set(), 0
for f in sorted(glob.glob(os.path.join(a.dir, 'cross_references_*.db'))):
    for fb, fc, fv, tb, tc, ts, te, votes in sqlite3.connect(f).execute('select from_book,from_chapter,from_verse,to_book,to_chapter,to_verse_start,to_verse_end,votes from cross_references'):
        b1, b2 = IDX.get(norm(fb)), IDX.get(norm(tb))
        if b1 is None: unknown.add(fb); continue
        if b2 is None: unknown.add(tb); continue
        if votes is None or votes < a.min_votes: continue
        if not (ok(b1, fc, fv) and ok(b2, tc, ts)): bad += 1; continue   # 개역한글 절 구성과 다른 참조는 건너뜀
        te = te if te and te >= ts and ok(b2, tc, te) else ts
        rows.append((b1, fc, fv, votes, b2, tc, ts, te))
if unknown: sys.exit(f'모르는 책 이름: {sorted(unknown)}')
out = [dict() for _ in range(66)]
rows.sort(key=lambda r: -r[3])
for b1, fc, fv, votes, b2, tc, ts, te in rows:
    l = out[b1].setdefault(f'{fc}:{fv}', [])
    if len(l) < a.top and not any(x[:3] == [b2, tc, ts] for x in l): l.append([b2, tc, ts, te])
d = os.path.join(ROOT, 'data/xref'); os.makedirs(d, exist_ok=True)
for b in range(66): json.dump(out[b], open(os.path.join(d, f'{b}.json'), 'w', encoding='utf-8'), separators=(',', ':'))
n = sum(len(x) for x in out); print(f'OK 참조 {len(rows)}건 중 상위 {a.top}개씩 → 구절 {n}개에 연결, 절 구성 불일치로 제외 {bad}건')
