#!/usr/bin/env python3
"""개역한글 JSON(권별 구조) -> PWA용 data/krv/ (index.json + books/<번호>.json) 변환 + 검증.

입력: bluesaurel/Korean-Bible-1961-KRV 의 bible_1961_krv.json (영문 책 이름)
사용: python3 scripts/build_pwa_data.py <입력.json> [--commit <해시>]
본문 문자열은 한 글자도 바꾸지 않는다(동일성 유지). 구조가 기대와 다르면 중단한다.
"""
import argparse, json, os, sys, unicodedata

# (한글 이름, 장 수) — js/books.js 와 동일해야 한다
BOOKS = [("창세기",50),("출애굽기",40),("레위기",27),("민수기",36),("신명기",34),("여호수아",24),("사사기",21),("룻기",4),("사무엘상",31),("사무엘하",24),("열왕기상",22),("열왕기하",25),("역대상",29),("역대하",36),("에스라",10),("느헤미야",13),("에스더",10),("욥기",42),("시편",150),("잠언",31),("전도서",12),("아가",8),("이사야",66),("예레미야",52),("예레미야애가",5),("에스겔",48),("다니엘",12),("호세아",14),("요엘",3),("아모스",9),("오바댜",1),("요나",4),("미가",7),("나훔",3),("하박국",3),("스바냐",3),("학개",2),("스가랴",14),("말라기",4),("마태복음",28),("마가복음",16),("누가복음",24),("요한복음",21),("사도행전",28),("로마서",16),("고린도전서",16),("고린도후서",13),("갈라디아서",6),("에베소서",6),("빌립보서",4),("골로새서",4),("데살로니가전서",5),("데살로니가후서",3),("디모데전서",6),("디모데후서",4),("디도서",3),("빌레몬서",1),("히브리서",13),("야고보서",5),("베드로전서",5),("베드로후서",3),("요한일서",5),("요한이서",1),("요한삼서",1),("유다서",1),("요한계시록",22)]
EN = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1Samuel","2Samuel","1Kings","2Kings","1Chronicles","2Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","SongofSolomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1Corinthians","2Corinthians","Galatians","Ephesians","Philippians","Colossians","1Thessalonians","2Thessalonians","1Timothy","2Timothy","Titus","Philemon","Hebrews","James","1Peter","2Peter","1John","2John","3John","Jude","Revelation"]
EXPECT_OT, EXPECT_NT = 23145, 7957   # 개신교 표준 절 수

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("--out", default="data/krv"); ap.add_argument("--commit", default="")
    a = ap.parse_args()
    raw = {b["book"]: b for b in json.load(open(a.src, encoding="utf-8"))}
    errors, counts, books = [], [], []
    for i, (name, chs) in enumerate(BOOKS):
        b = raw.get(EN[i])
        if not b: errors.append(f"{name}: 원본에 없음"); counts.append([]); books.append([]); continue
        by = {c["chapter"]: c for c in b["chapters"]}
        if sorted(by) != list(range(1, chs + 1)): errors.append(f"{name}: 장 구성 불일치")
        chapters, cnt = [], []
        for c in range(1, chs + 1):
            vs = {v["verse"]: v["text"] for v in by.get(c, {"verses": []})["verses"]}
            if sorted(vs) != list(range(1, len(vs) + 1)) or not vs: errors.append(f"{name} {c}장: 절 번호 문제"); continue
            texts = [vs[k] for k in range(1, len(vs) + 1)]
            if any(not t.strip() for t in texts): errors.append(f"{name} {c}장: 빈 절")
            if any(unicodedata.normalize("NFC", t) != t for t in texts): errors.append(f"{name} {c}장: NFC 아님")
            chapters.append(texts); cnt.append(len(texts))
        books.append(chapters); counts.append(cnt)
    ot = sum(sum(c) for c in counts[:39]); nt = sum(sum(c) for c in counts[39:])
    if ot != EXPECT_OT: errors.append(f"구약 절 수 {ot} (표준 {EXPECT_OT})")
    if nt != EXPECT_NT: errors.append(f"신약 절 수 {nt} (표준 {EXPECT_NT})")
    if errors: sys.exit("검증 실패:\n  " + "\n  ".join(errors[:30]))
    os.makedirs(os.path.join(a.out, "books"), exist_ok=True)
    for i, chapters in enumerate(books):
        with open(os.path.join(a.out, "books", f"{i}.json"), "w", encoding="utf-8") as f:
            json.dump(chapters, f, ensure_ascii=False, separators=(",", ":"))
    index = {
        "id": "krv", "version": "개역한글",
        "attribution": "성경전서 개역한글판 © 대한성서공회 (저작재산권 보호기간 2011년 12월 31일 소멸)",
        "note": "1961년 표기를 그대로 유지합니다. 시편의 표제([다윗의 시] 등)는 포함하지 않았습니다.",
        "source": "bluesaurel/Korean-Bible-1961-KRV " + a.commit,
        "counts": counts,
    }
    with open(os.path.join(a.out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
    print(f"OK 66권 {sum(len(c) for c in counts)}장 {ot+nt}절 (구약 {ot}, 신약 {nt})")

if __name__ == "__main__":
    main()
