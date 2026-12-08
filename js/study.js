// 공부 도우미: 장별 해설(직접 작성, 참고용) + 관련 구절(OpenBible.info 교차참조, CC BY)
let notes = null, notesP = null;
const xrefs = new Map();

/** 해설 전체(약 60KB)를 한 번만 받아 둡니다. 실패하면 빈 객체. */
export function loadNotes() {
  if (notes) return Promise.resolve(notes);
  if (!notesP) notesP = fetch('data/notes.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((d) => (notes = d));
  return notesP;
}
/** {t: 제목, s: 요약, k: [[절, 풀이]], a: 적용} 또는 null */
export const noteOf = (b, c) => (notes && notes[`${b}:${c}`]) || null;
export const hasNote = (b, c) => !!noteOf(b, c);

/** 한 절의 관련 구절 [[책, 장, 절, 끝절], ...] (없으면 빈 배열) */
export async function xrefOf(b, c, v) {
  if (!xrefs.has(b)) {
    try { const r = await fetch(`data/xref/${b}.json`); xrefs.set(b, r.ok ? await r.json() : {}); } catch { return null; }
  }
  return xrefs.get(b)[`${c}:${v}`] || [];
}
