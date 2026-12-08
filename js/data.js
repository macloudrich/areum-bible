// 본문 불러오기: data/krv/index.json + books/<번호>.json (한 권씩 필요할 때 로드)
let index = null; const books = new Map();
export async function loadIndex() {
  if (!index) { const r = await fetch('data/krv/index.json'); if (!r.ok) throw new Error('index'); index = await r.json(); }
  return index;
}
export async function loadBook(id) {
  if (!books.has(id)) { const r = await fetch(`data/krv/books/${id}.json`); if (!r.ok) throw new Error('book ' + id); books.set(id, await r.json()); }
  return books.get(id);
}
/** parseRef 에 넘기는 절 수 조회 (색인이 로드된 뒤 사용) */
export const verseCount = (b, c) => (index && index.counts[b] && index.counts[b][c - 1]) || null;
